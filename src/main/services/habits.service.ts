import { randomUUID } from 'node:crypto';
import type {
  HabitDetail,
  HabitLog,
  HabitRecurrenceRule,
  HabitsOverview,
  IpcRequest,
  RoutineDetail,
} from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { AppError } from '../db/errors';
import type { HabitRow, HabitsRepository, RoutineRow } from '../repositories/habits.repository';
import type { LifeRepository } from '../repositories/life.repository';
import { addDaysToIsoDate, formatLocalIsoDate, getWeekdayForIsoDate } from './date-utils';

function resolveRecurrenceDays(
  rule: HabitRecurrenceRule,
  customDays?: readonly number[],
): number[] {
  switch (rule) {
    case 'daily':
      return [0, 1, 2, 3, 4, 5, 6];
    case 'weekdays':
      return [1, 2, 3, 4, 5];
    case 'weekends':
      return [0, 6];
    case 'custom': {
      const unique = [...new Set(customDays ?? [])].filter((d) => d >= 0 && d <= 6).sort();
      return unique.length > 0 ? unique : [0, 1, 2, 3, 4, 5, 6];
    }
  }
}

function parseRecurrenceDaysJson(raw: string): number[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (item): item is number => typeof item === 'number' && item >= 0 && item <= 6,
      );
    }
  } catch {
    // fallback below
  }
  return [0, 1, 2, 3, 4, 5, 6];
}

export class HabitsService {
  constructor(
    private readonly habitsRepository: HabitsRepository,
    private readonly lifeRepository: LifeRepository,
    private readonly getToday: () => string = () => formatLocalIsoDate(),
  ) {}

  private computeStats(
    habit: HabitRow,
    days: readonly number[],
    logs: readonly HabitLog[],
    targetDate: string,
  ): {
    isScheduledToday: boolean;
    todayCompleted: boolean;
    todayValue: number;
    currentStreak: number;
    bestStreak: number;
    completionRate: number;
  } {
    const daySet = new Set(days);
    const logsByDate = new Map(logs.map((log) => [log.logDate, log]));
    const todayLog = logsByDate.get(targetDate);
    const isScheduledToday = daySet.has(getWeekdayForIsoDate(targetDate));

    const lookbackDays = 30;
    let scheduledInWindow = 0;
    let completedInWindow = 0;
    let bestStreak = 0;
    let runningStreak = 0;

    // Evaluate historical 30-day window forward for bestStreak and completionRate (BR-031, BR-033).
    const createdDate = habit.createdAt.slice(0, 10);
    for (let offset = lookbackDays - 1; offset >= 0; offset--) {
      const date = addDaysToIsoDate(targetDate, -offset);
      if (!daySet.has(getWeekdayForIsoDate(date))) {
        continue;
      }
      const log = logsByDate.get(date);
      if (date >= createdDate || log !== undefined) {
        scheduledInWindow++;
        if (log?.completed) {
          completedInWindow++;
        }
      }
      if (log?.completed) {
        runningStreak++;
        bestStreak = Math.max(bestStreak, runningStreak);
      } else if (date < targetDate) {
        runningStreak = 0;
      }
    }

    // Current streak walking backward from targetDate (skipping today if not yet logged today).
    let currentStreak = 0;
    for (let offset = 0; offset < 365; offset++) {
      const date = addDaysToIsoDate(targetDate, -offset);
      if (!daySet.has(getWeekdayForIsoDate(date))) {
        continue;
      }
      const log = logsByDate.get(date);
      if (log?.completed) {
        currentStreak++;
      } else if (offset === 0) {
        continue;
      } else {
        break;
      }
    }
    bestStreak = Math.max(bestStreak, currentStreak);

    const completionRate =
      scheduledInWindow > 0 ? Math.round((completedInWindow / scheduledInWindow) * 100) : 0;

    return {
      isScheduledToday,
      todayCompleted: todayLog?.completed ?? false,
      todayValue: todayLog?.value ?? 0,
      currentStreak,
      bestStreak,
      completionRate,
    };
  }

  private hydrateHabits(rows: readonly HabitRow[], targetDate: string): HabitDetail[] {
    if (rows.length === 0) {
      return [];
    }
    const habitIds = rows.map((row) => row.id);
    const logs = this.habitsRepository.listLogsByHabitIds(habitIds);
    const areasById = new Map(
      this.lifeRepository.listAreas(true).map((area) => [area.id, area.name]),
    );

    return rows.map((row) => {
      const habitLogs = logs.filter((l) => l.habitId === row.id);
      const recurrenceDays = parseRecurrenceDaysJson(row.recurrenceDays);
      const stats = this.computeStats(row, recurrenceDays, habitLogs, targetDate);

      return {
        id: row.id,
        lifeAreaId: row.lifeAreaId,
        lifeAreaName: row.lifeAreaId ? (areasById.get(row.lifeAreaId) ?? null) : null,
        name: row.name,
        description: row.description,
        recurrenceRule: row.recurrenceRule,
        recurrenceDays,
        targetValue: row.targetValue,
        unit: row.unit,
        status: row.status,
        ...stats,
        recentLogs: habitLogs.slice(0, 14),
        createdAt: row.createdAt,
        updatedAt: row.updatedAt,
      };
    });
  }

  private hydrateRoutines(
    rows: readonly RoutineRow[],
    habitsById: ReadonlyMap<string, HabitDetail>,
  ): RoutineDetail[] {
    if (rows.length === 0) {
      return [];
    }
    const items = this.habitsRepository.listRoutineItems(rows.map((r) => r.id));

    return rows.map((row) => {
      const rowItems = items.filter((item) => item.routineId === row.id);
      const mappedHabits = rowItems
        .map((item) => habitsById.get(item.habitId))
        .filter((h): h is HabitDetail => Boolean(h))
        .map((h) => ({
          id: h.id,
          name: h.name,
          todayCompleted: h.todayCompleted,
        }));

      return {
        ...row,
        habitIds: mappedHabits.map((h) => h.id),
        habits: mappedHabits,
        completedCount: mappedHabits.filter((h) => h.todayCompleted).length,
        totalCount: mappedHabits.length,
      };
    });
  }

  listHabits(input: IpcRequest<typeof IPC_CHANNELS.HABITS_LIST> = {}): HabitsOverview {
    const targetDate = input.date ?? this.getToday();
    const habitRows = this.habitsRepository.listHabits(input.includeArchived ?? false);
    const hydratedHabits = this.hydrateHabits(habitRows, targetDate);
    const allActiveHabits = input.includeArchived ? hydratedHabits : hydratedHabits;
    const habitsById = new Map(allActiveHabits.map((h) => [h.id, h]));
    const routineRows = this.habitsRepository.listRoutines();

    return {
      date: targetDate,
      habits: hydratedHabits,
      routines: this.hydrateRoutines(routineRows, habitsById),
    };
  }

  createHabit(input: IpcRequest<typeof IPC_CHANNELS.HABITS_CREATE>): HabitDetail {
    if (input.lifeAreaId && !this.lifeRepository.findAreaById(input.lifeAreaId)) {
      throw new AppError('VALIDATION_ERROR', 'Selected life area does not exist.');
    }
    const rule = input.recurrenceRule ?? 'daily';
    const days = resolveRecurrenceDays(rule, input.recurrenceDays);
    const now = new Date().toISOString();

    const created = this.habitsRepository.createHabit({
      id: randomUUID(),
      lifeAreaId: input.lifeAreaId ?? null,
      name: input.name.trim(),
      description: input.description?.trim() ?? '',
      recurrenceRule: rule,
      recurrenceDays: JSON.stringify(days),
      targetValue: input.targetValue ?? 1,
      unit: input.unit?.trim() ?? 'check',
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });

    const [detail] = this.hydrateHabits([created], this.getToday());
    if (!detail) {
      throw new AppError('INTERNAL_ERROR', 'Unable to load created habit.');
    }
    return detail;
  }

  updateHabit(input: IpcRequest<typeof IPC_CHANNELS.HABITS_UPDATE>): HabitDetail {
    const existing = this.habitsRepository.findHabitById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Habit not found.');
    }
    if (input.lifeAreaId && !this.lifeRepository.findAreaById(input.lifeAreaId)) {
      throw new AppError('VALIDATION_ERROR', 'Selected life area does not exist.');
    }

    const nextRule = input.recurrenceRule ?? existing.recurrenceRule;
    const nextDays =
      input.recurrenceRule !== undefined || input.recurrenceDays !== undefined
        ? JSON.stringify(
            resolveRecurrenceDays(
              nextRule,
              input.recurrenceDays ?? parseRecurrenceDaysJson(existing.recurrenceDays),
            ),
          )
        : undefined;

    const updated = this.habitsRepository.updateHabit(input.id, {
      ...(input.lifeAreaId !== undefined ? { lifeAreaId: input.lifeAreaId } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.recurrenceRule !== undefined ? { recurrenceRule: input.recurrenceRule } : {}),
      ...(nextDays !== undefined ? { recurrenceDays: nextDays } : {}),
      ...(input.targetValue !== undefined ? { targetValue: input.targetValue } : {}),
      ...(input.unit !== undefined ? { unit: input.unit.trim() } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      updatedAt: new Date().toISOString(),
    });
    if (!updated) {
      throw new AppError('NOT_FOUND', 'Habit not found.');
    }
    const [detail] = this.hydrateHabits([updated], this.getToday());
    if (!detail) {
      throw new AppError('NOT_FOUND', 'Habit not found.');
    }
    return detail;
  }

  logHabit(input: IpcRequest<typeof IPC_CHANNELS.HABITS_LOG>): HabitDetail {
    const habit = this.habitsRepository.findHabitById(input.habitId);
    if (!habit) {
      throw new AppError('NOT_FOUND', 'Habit not found.');
    }
    const now = new Date().toISOString();
    this.habitsRepository.upsertLog({
      id: randomUUID(),
      habitId: input.habitId,
      logDate: input.logDate,
      completed: input.completed,
      value: input.value ?? (input.completed ? habit.targetValue : 0),
      createdAt: now,
      updatedAt: now,
    });

    const [detail] = this.hydrateHabits([habit], input.logDate);
    if (!detail) {
      throw new AppError('NOT_FOUND', 'Habit not found.');
    }
    return detail;
  }

  createRoutine(input: IpcRequest<typeof IPC_CHANNELS.ROUTINES_CREATE>): RoutineDetail {
    const uniqueHabitIds = [...new Set(input.habitIds ?? [])];
    for (const habitId of uniqueHabitIds) {
      if (!this.habitsRepository.findHabitById(habitId)) {
        throw new AppError('VALIDATION_ERROR', 'One or more routine habits do not exist.');
      }
    }

    const now = new Date().toISOString();
    const id = randomUUID();
    const created = this.habitsRepository.createRoutine(
      {
        id,
        name: input.name.trim(),
        routineType: input.routineType,
        createdAt: now,
        updatedAt: now,
      },
      uniqueHabitIds.map((habitId, index) => ({
        id: randomUUID(),
        routineId: id,
        habitId,
        position: index,
      })),
    );

    const hydratedHabits = this.hydrateHabits(
      this.habitsRepository.listHabits(true),
      this.getToday(),
    );
    const habitsById = new Map(hydratedHabits.map((h) => [h.id, h]));
    const [detail] = this.hydrateRoutines([created], habitsById);
    if (!detail) {
      throw new AppError('INTERNAL_ERROR', 'Unable to load created routine.');
    }
    return detail;
  }

  updateRoutine(input: IpcRequest<typeof IPC_CHANNELS.ROUTINES_UPDATE>): RoutineDetail {
    const existing = this.habitsRepository.findRoutineById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Routine not found.');
    }
    let nextItems;
    if (input.habitIds !== undefined) {
      const uniqueHabitIds = [...new Set(input.habitIds)];
      for (const habitId of uniqueHabitIds) {
        if (!this.habitsRepository.findHabitById(habitId)) {
          throw new AppError('VALIDATION_ERROR', 'One or more routine habits do not exist.');
        }
      }
      nextItems = uniqueHabitIds.map((habitId, index) => ({
        id: randomUUID(),
        routineId: input.id,
        habitId,
        position: index,
      }));
    }

    const updated = this.habitsRepository.updateRoutine(
      input.id,
      {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.routineType !== undefined ? { routineType: input.routineType } : {}),
        updatedAt: new Date().toISOString(),
      },
      nextItems,
    );
    if (!updated) {
      throw new AppError('NOT_FOUND', 'Routine not found.');
    }
    const hydratedHabits = this.hydrateHabits(
      this.habitsRepository.listHabits(true),
      this.getToday(),
    );
    const habitsById = new Map(hydratedHabits.map((h) => [h.id, h]));
    const [detail] = this.hydrateRoutines([updated], habitsById);
    if (!detail) {
      throw new AppError('NOT_FOUND', 'Routine not found.');
    }
    return detail;
  }

  deleteRoutine(id: string): { deleted: true } {
    const deleted = this.habitsRepository.deleteRoutine(id);
    if (!deleted) {
      throw new AppError('NOT_FOUND', 'Routine not found.');
    }
    return { deleted: true };
  }
}
