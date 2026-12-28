import { randomUUID } from 'node:crypto';
import type {
  AvailabilityRule,
  CalendarEvent,
  DayWorkloadSummary,
  IpcRequest,
  PlannerOverview,
  PlannerProposal,
  ProposedTimeBlock,
  SchedulingConflict,
  TimeBlockDetail,
} from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { AppError } from '../db/errors';
import type { PlannerRepository, TimeBlockRow } from '../repositories/planner.repository';
import type { TasksRepository } from '../repositories/tasks.repository';
import {
  addDaysToIsoDate,
  epochMinutesToLocalDateTime,
  formatLocalIsoDate,
  getWeekdayForIsoDate,
  parseLocalDateTimeToEpochMinutes,
  parseTimeToMinutes,
} from './date-utils';

const PRIORITY_WEIGHT: Record<string, number> = {
  urgent: 4,
  high: 3,
  medium: 2,
  low: 1,
};

interface Interval {
  readonly startMin: number;
  readonly endMin: number;
}

function intervalsOverlap(aStart: number, aEnd: number, bStart: number, bEnd: number): boolean {
  return aStart < bEnd && bStart < aEnd;
}

function subtractBusyIntervals(
  windowStart: number,
  windowEnd: number,
  busy: readonly Interval[],
): Interval[] {
  let free: Interval[] = [{ startMin: windowStart, endMin: windowEnd }];
  for (const b of busy) {
    const next: Interval[] = [];
    for (const slot of free) {
      if (!intervalsOverlap(slot.startMin, slot.endMin, b.startMin, b.endMin)) {
        next.push(slot);
        continue;
      }
      if (b.startMin > slot.startMin) {
        next.push({ startMin: slot.startMin, endMin: b.startMin });
      }
      if (b.endMin < slot.endMin) {
        next.push({ startMin: b.endMin, endMin: slot.endMin });
      }
    }
    free = next;
  }
  return free.filter((slot) => slot.endMin > slot.startMin);
}

export class PlannerService {
  constructor(
    private readonly plannerRepository: PlannerRepository,
    private readonly tasksRepository: TasksRepository,
    private readonly getToday: () => string = () => formatLocalIsoDate(),
  ) {}

  initializeDefaults(): void {
    const existing = this.plannerRepository.listAvailabilityRules();
    if (existing.length > 0) {
      return;
    }
    const now = new Date().toISOString();
    const defaults: AvailabilityRule[] = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
      id: randomUUID(),
      weekday,
      startTime: '09:00',
      endTime: '17:00',
      available: weekday >= 1 && weekday <= 5,
      createdAt: now,
      updatedAt: now,
    }));
    this.plannerRepository.insertDefaultAvailabilityRules(defaults);
  }

  private assertValidRange(startAt: string, endAt: string): void {
    const startMin = parseLocalDateTimeToEpochMinutes(startAt);
    const endMin = parseLocalDateTimeToEpochMinutes(endAt);
    if (endMin <= startMin) {
      throw new AppError('VALIDATION_ERROR', 'End time must be after start time.');
    }
  }

  private hydrateTimeBlocks(rows: readonly TimeBlockRow[]): TimeBlockDetail[] {
    if (rows.length === 0) {
      return [];
    }
    const tasksById = new Map(
      this.tasksRepository.listTasks().map((task) => [task.id, task.title]),
    );
    return rows.map((row) => {
      const startMin = parseLocalDateTimeToEpochMinutes(row.startAt);
      const endMin = parseLocalDateTimeToEpochMinutes(row.endAt);
      return {
        ...row,
        taskTitle: row.taskId ? (tasksById.get(row.taskId) ?? null) : null,
        durationMinutes: Math.max(0, endMin - startMin),
      };
    });
  }

  private findConflictsForRange(
    startAt: string,
    endAt: string,
    excludeBlockId?: string,
  ): SchedulingConflict[] {
    const datePrefix = startAt.slice(0, 10);
    const endDatePrefix = endAt.slice(0, 10);
    const rangeStart = `${datePrefix}T00:00`;
    const rangeEnd = `${addDaysToIsoDate(endDatePrefix, 1)}T00:00`;

    const sMin = parseLocalDateTimeToEpochMinutes(startAt);
    const eMin = parseLocalDateTimeToEpochMinutes(endAt);
    const conflicts: SchedulingConflict[] = [];

    for (const block of this.plannerRepository.listTimeBlocksInRange(rangeStart, rangeEnd)) {
      if (block.id === excludeBlockId || block.status === 'cancelled') {
        continue;
      }
      const bStart = parseLocalDateTimeToEpochMinutes(block.startAt);
      const bEnd = parseLocalDateTimeToEpochMinutes(block.endAt);
      if (intervalsOverlap(sMin, eMin, bStart, bEnd)) {
        conflicts.push({
          sourceId: excludeBlockId ?? 'candidate',
          sourceTitle: 'Requested block',
          targetId: block.id,
          targetTitle: block.title,
          targetKind: 'time_block',
          startAt: block.startAt,
          endAt: block.endAt,
        });
      }
    }

    for (const event of this.plannerRepository.listCalendarEventsInRange(rangeStart, rangeEnd)) {
      if (!event.isFixed) {
        continue;
      }
      const evStart = parseLocalDateTimeToEpochMinutes(event.startAt);
      const evEnd = parseLocalDateTimeToEpochMinutes(event.endAt);
      if (intervalsOverlap(sMin, eMin, evStart, evEnd)) {
        conflicts.push({
          sourceId: excludeBlockId ?? 'candidate',
          sourceTitle: 'Requested block',
          targetId: event.id,
          targetTitle: event.title,
          targetKind: 'calendar_event',
          startAt: event.startAt,
          endAt: event.endAt,
        });
      }
    }

    return conflicts;
  }

  private detectOverviewConflicts(
    blocks: readonly TimeBlockDetail[],
    events: readonly CalendarEvent[],
  ): SchedulingConflict[] {
    const conflicts: SchedulingConflict[] = [];
    const activeBlocks = blocks.filter((b) => b.status !== 'cancelled');

    for (let i = 0; i < activeBlocks.length; i++) {
      const a = activeBlocks[i];
      if (!a) {
        continue;
      }
      const aStart = parseLocalDateTimeToEpochMinutes(a.startAt);
      const aEnd = parseLocalDateTimeToEpochMinutes(a.endAt);

      for (let j = i + 1; j < activeBlocks.length; j++) {
        const b = activeBlocks[j];
        if (!b) {
          continue;
        }
        const bStart = parseLocalDateTimeToEpochMinutes(b.startAt);
        const bEnd = parseLocalDateTimeToEpochMinutes(b.endAt);
        if (intervalsOverlap(aStart, aEnd, bStart, bEnd)) {
          conflicts.push({
            sourceId: a.id,
            sourceTitle: a.title,
            targetId: b.id,
            targetTitle: b.title,
            targetKind: 'time_block',
            startAt: b.startAt,
            endAt: b.endAt,
          });
        }
      }

      for (const ev of events) {
        if (!ev.isFixed) {
          continue;
        }
        const evStart = parseLocalDateTimeToEpochMinutes(ev.startAt);
        const evEnd = parseLocalDateTimeToEpochMinutes(ev.endAt);
        if (intervalsOverlap(aStart, aEnd, evStart, evEnd)) {
          conflicts.push({
            sourceId: a.id,
            sourceTitle: a.title,
            targetId: ev.id,
            targetTitle: ev.title,
            targetKind: 'calendar_event',
            startAt: ev.startAt,
            endAt: ev.endAt,
          });
        }
      }
    }

    return conflicts;
  }

  getOverview(input: IpcRequest<typeof IPC_CHANNELS.PLANNER_GET_OVERVIEW>): PlannerOverview {
    this.initializeDefaults();
    const days = input.days ?? 7;
    const startDate = input.startDate;
    const endDate = addDaysToIsoDate(startDate, days - 1);
    const boundStart = `${startDate}T00:00`;
    const boundEndExclusive = `${addDaysToIsoDate(endDate, 1)}T00:00`;

    const availabilityRules = this.plannerRepository.listAvailabilityRules();
    const rulesByWeekday = new Map(availabilityRules.map((rule) => [rule.weekday, rule]));
    const calendarEvents = this.plannerRepository.listCalendarEventsInRange(
      boundStart,
      boundEndExclusive,
    );
    const timeBlocks = this.hydrateTimeBlocks(
      this.plannerRepository.listTimeBlocksInRange(boundStart, boundEndExclusive),
    );
    const conflicts = this.detectOverviewConflicts(timeBlocks, calendarEvents);

    const dayWorkloads: DayWorkloadSummary[] = [];
    let totalAvailableMinutes = 0;
    let totalPlannedMinutes = 0;

    for (let offset = 0; offset < days; offset++) {
      const date = addDaysToIsoDate(startDate, offset);
      const dayStartMin = parseLocalDateTimeToEpochMinutes(`${date}T00:00`);
      const dayEndMin = dayStartMin + 24 * 60;
      const weekday = getWeekdayForIsoDate(date);
      const rule = rulesByWeekday.get(weekday);

      let grossAvailable = 0;
      if (rule && rule.available) {
        const s = parseTimeToMinutes(rule.startTime);
        const e = parseTimeToMinutes(rule.endTime);
        grossAvailable = Math.max(0, e - s);
      }

      let fixedMinutes = 0;
      for (const ev of calendarEvents) {
        if (!ev.isFixed) {
          continue;
        }
        const evStart = Math.max(dayStartMin, parseLocalDateTimeToEpochMinutes(ev.startAt));
        const evEnd = Math.min(dayEndMin, parseLocalDateTimeToEpochMinutes(ev.endAt));
        if (evEnd > evStart) {
          fixedMinutes += evEnd - evStart;
        }
      }

      const netAvailable = Math.max(0, grossAvailable - fixedMinutes);
      let plannedMinutes = 0;
      let completedMinutes = 0;

      for (const block of timeBlocks) {
        if (block.status === 'cancelled') {
          continue;
        }
        const bStart = Math.max(dayStartMin, parseLocalDateTimeToEpochMinutes(block.startAt));
        const bEnd = Math.min(dayEndMin, parseLocalDateTimeToEpochMinutes(block.endAt));
        if (bEnd > bStart) {
          const mins = bEnd - bStart;
          plannedMinutes += mins;
          if (block.status === 'completed') {
            completedMinutes += mins;
          }
        }
      }

      const remainingCapacityMinutes = netAvailable - plannedMinutes;
      totalAvailableMinutes += netAvailable;
      totalPlannedMinutes += plannedMinutes;

      dayWorkloads.push({
        date,
        availableMinutes: netAvailable,
        fixedMinutes,
        plannedMinutes,
        completedMinutes,
        remainingCapacityMinutes,
        isOverloaded: plannedMinutes > netAvailable,
      });
    }

    return {
      startDate,
      endDate,
      availabilityRules,
      calendarEvents,
      timeBlocks,
      conflicts,
      dayWorkloads,
      totalAvailableMinutes,
      totalPlannedMinutes,
      isOverloaded:
        totalPlannedMinutes > totalAvailableMinutes || dayWorkloads.some((d) => d.isOverloaded),
    };
  }

  setAvailabilityRule(
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_SET_AVAILABILITY_RULE>,
  ): AvailabilityRule {
    if (parseTimeToMinutes(input.endTime) <= parseTimeToMinutes(input.startTime)) {
      throw new AppError('VALIDATION_ERROR', 'Availability end time must be after start time.');
    }
    const now = new Date().toISOString();
    return this.plannerRepository.upsertAvailabilityRule({
      id: randomUUID(),
      weekday: input.weekday,
      startTime: input.startTime,
      endTime: input.endTime,
      available: input.available,
      createdAt: now,
      updatedAt: now,
    });
  }

  createCalendarEvent(input: IpcRequest<typeof IPC_CHANNELS.PLANNER_CREATE_EVENT>): CalendarEvent {
    this.assertValidRange(input.startAt, input.endAt);
    const now = new Date().toISOString();
    return this.plannerRepository.createCalendarEvent({
      id: randomUUID(),
      title: input.title.trim(),
      startAt: input.startAt,
      endAt: input.endAt,
      isFixed: input.isFixed ?? true,
      createdAt: now,
      updatedAt: now,
    });
  }

  deleteCalendarEvent(id: string): { deleted: true } {
    const deleted = this.plannerRepository.deleteCalendarEvent(id);
    if (!deleted) {
      throw new AppError('NOT_FOUND', 'Calendar event not found.');
    }
    return { deleted: true };
  }

  createTimeBlock(
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_CREATE_TIME_BLOCK>,
  ): TimeBlockDetail {
    this.assertValidRange(input.startAt, input.endAt);
    if (input.taskId) {
      const task = this.tasksRepository.findTaskById(input.taskId);
      if (!task) {
        throw new AppError('VALIDATION_ERROR', 'Selected task does not exist.');
      }
    }

    if (!input.allowOverlap) {
      const conflicts = this.findConflictsForRange(input.startAt, input.endAt);
      if (conflicts.length > 0) {
        const first = conflicts[0];
        throw new AppError(
          'VALIDATION_ERROR',
          `Scheduling conflict with '${first?.targetTitle ?? 'existing item'}' (${first?.startAt} - ${first?.endAt}).`,
          { conflicts },
        );
      }
    }

    const now = new Date().toISOString();
    const planDate = input.startAt.slice(0, 10);
    const plan = this.plannerRepository.ensureDailyPlan(planDate, () => randomUUID(), now);

    const created = this.plannerRepository.createTimeBlock({
      id: randomUUID(),
      taskId: input.taskId ?? null,
      planId: plan.id,
      title: input.title.trim(),
      startAt: input.startAt,
      endAt: input.endAt,
      isFixed: input.isFixed ?? false,
      status: 'planned',
      createdAt: now,
      updatedAt: now,
    });

    if (input.taskId) {
      const task = this.tasksRepository.findTaskById(input.taskId);
      if (task && (task.status === 'inbox' || task.status === 'pending')) {
        this.tasksRepository.updateTask(
          task.id,
          { status: 'scheduled', updatedAt: now },
          {
            historyEntry: {
              id: randomUUID(),
              taskId: task.id,
              oldStatus: task.status,
              newStatus: 'scheduled',
              oldDueDate: task.dueDate,
              newDueDate: task.dueDate,
              reason: 'Scheduled into planner time block',
              createdAt: now,
            },
          },
        );
      }
    }

    const [detail] = this.hydrateTimeBlocks([created]);
    if (!detail) {
      throw new AppError('INTERNAL_ERROR', 'Unable to load created time block.');
    }
    return detail;
  }

  updateTimeBlock(
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_UPDATE_TIME_BLOCK>,
  ): TimeBlockDetail {
    const existing = this.plannerRepository.findTimeBlockById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Time block not found.');
    }
    const nextStart = input.startAt ?? existing.startAt;
    const nextEnd = input.endAt ?? existing.endAt;
    this.assertValidRange(nextStart, nextEnd);

    const nextStatus = input.status ?? existing.status;
    if (!input.allowOverlap && nextStatus !== 'cancelled') {
      const conflicts = this.findConflictsForRange(nextStart, nextEnd, existing.id);
      if (conflicts.length > 0) {
        const first = conflicts[0];
        throw new AppError(
          'VALIDATION_ERROR',
          `Scheduling conflict with '${first?.targetTitle ?? 'existing item'}'.`,
          { conflicts },
        );
      }
    }

    const updated = this.plannerRepository.updateTimeBlock(input.id, {
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.startAt !== undefined ? { startAt: input.startAt } : {}),
      ...(input.endAt !== undefined ? { endAt: input.endAt } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.isFixed !== undefined ? { isFixed: input.isFixed } : {}),
      updatedAt: new Date().toISOString(),
    });
    if (!updated) {
      throw new AppError('NOT_FOUND', 'Time block not found.');
    }
    const [detail] = this.hydrateTimeBlocks([updated]);
    if (!detail) {
      throw new AppError('NOT_FOUND', 'Time block not found.');
    }
    return detail;
  }

  deleteTimeBlock(id: string): { deleted: true } {
    const deleted = this.plannerRepository.deleteTimeBlock(id);
    if (!deleted) {
      throw new AppError('NOT_FOUND', 'Time block not found.');
    }
    return { deleted: true };
  }

  generateProposal(
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_GENERATE_PROPOSAL>,
  ): PlannerProposal {
    this.initializeDefaults();
    const days = input.days ?? 7;
    const startDate = input.startDate;
    const endDate = addDaysToIsoDate(startDate, days - 1);
    const boundStart = `${startDate}T00:00`;
    const boundEndExclusive = `${addDaysToIsoDate(endDate, 1)}T00:00`;

    const rulesByWeekday = new Map(
      this.plannerRepository.listAvailabilityRules().map((r) => [r.weekday, r]),
    );
    const fixedEvents = this.plannerRepository
      .listCalendarEventsInRange(boundStart, boundEndExclusive)
      .filter((e) => e.isFixed);
    const existingBlocks = this.plannerRepository
      .listTimeBlocksInRange(boundStart, boundEndExclusive)
      .filter((b) => b.status !== 'cancelled');

    const busyIntervals: Interval[] = [
      ...fixedEvents.map((e) => ({
        startMin: parseLocalDateTimeToEpochMinutes(e.startAt),
        endMin: parseLocalDateTimeToEpochMinutes(e.endAt),
      })),
      ...existingBlocks.map((b) => ({
        startMin: parseLocalDateTimeToEpochMinutes(b.startAt),
        endMin: parseLocalDateTimeToEpochMinutes(b.endAt),
      })),
    ];

    // Collect free availability windows across the requested horizon.
    const freeSlots: Array<{ startMin: number; endMin: number }> = [];
    for (let offset = 0; offset < days; offset++) {
      const date = addDaysToIsoDate(startDate, offset);
      const rule = rulesByWeekday.get(getWeekdayForIsoDate(date));
      if (!rule || !rule.available) {
        continue;
      }
      const winStart = parseLocalDateTimeToEpochMinutes(`${date}T${rule.startTime}`);
      const winEnd = parseLocalDateTimeToEpochMinutes(`${date}T${rule.endTime}`);
      if (winEnd <= winStart) {
        continue;
      }
      freeSlots.push(...subtractBusyIntervals(winStart, winEnd, busyIntervals));
    }

    const totalFreeMinutes = freeSlots.reduce((sum, s) => sum + (s.endMin - s.startMin), 0);

    // Candidate tasks: open, not already scheduled in this window, and prerequisites satisfied.
    const scheduledTaskIds = new Set(
      existingBlocks.map((b) => b.taskId).filter((id): id is string => Boolean(id)),
    );
    const allTasks = this.tasksRepository.listTasks();
    const depEdges = this.tasksRepository.listAllDependencyEdges();
    const tasksById = new Map(allTasks.map((t) => [t.id, t]));

    const candidates = allTasks
      .filter(
        (task) =>
          (task.status === 'pending' ||
            task.status === 'inbox' ||
            task.status === 'postponed' ||
            task.status === 'in_progress') &&
          !scheduledTaskIds.has(task.id),
      )
      .sort((a, b) => {
        const aDue = a.dueDate ?? '9999-12-31';
        const bDue = b.dueDate ?? '9999-12-31';
        if (aDue !== bDue) {
          return aDue.localeCompare(bDue);
        }
        return (PRIORITY_WEIGHT[b.priority] ?? 0) - (PRIORITY_WEIGHT[a.priority] ?? 0);
      });

    const proposedBlocks: ProposedTimeBlock[] = [];
    const unscheduledTasks: Array<{
      taskId: string;
      title: string;
      estimatedMinutes: number;
      reason: string;
    }> = [];
    const warnings: string[] = [];

    for (const task of candidates) {
      const duration = task.estimatedMinutes ?? 30;
      const incompleteDeps = depEdges
        .filter((edge) => edge.taskId === task.id)
        .map((edge) => tasksById.get(edge.dependsOnTaskId))
        .filter((dep) => dep && dep.status !== 'completed' && dep.status !== 'cancelled');

      if (incompleteDeps.length > 0) {
        unscheduledTasks.push({
          taskId: task.id,
          title: task.title,
          estimatedMinutes: duration,
          reason: `Blocked by ${incompleteDeps.length} incomplete prerequisite task(s).`,
        });
        continue;
      }

      const slotIndex = freeSlots.findIndex((slot) => slot.endMin - slot.startMin >= duration);
      if (slotIndex === -1) {
        unscheduledTasks.push({
          taskId: task.id,
          title: task.title,
          estimatedMinutes: duration,
          reason: 'Insufficient contiguous available time in selected range.',
        });
        continue;
      }

      const slot = freeSlots[slotIndex];
      if (!slot) {
        continue;
      }
      const startAt = epochMinutesToLocalDateTime(slot.startMin);
      const endAt = epochMinutesToLocalDateTime(slot.startMin + duration);
      proposedBlocks.push({
        taskId: task.id,
        title: task.title,
        startAt,
        endAt,
        durationMinutes: duration,
        priority: task.priority,
      });

      const remaining = slot.endMin - (slot.startMin + duration);
      if (remaining > 0) {
        freeSlots[slotIndex] = { startMin: slot.startMin + duration, endMin: slot.endMin };
      } else {
        freeSlots.splice(slotIndex, 1);
      }
    }

    const totalProposedMinutes = proposedBlocks.reduce((sum, b) => sum + b.durationMinutes, 0);
    const remainingCapacityMinutes = Math.max(0, totalFreeMinutes - totalProposedMinutes);
    const isOverloaded = unscheduledTasks.some(
      (t) => t.reason === 'Insufficient contiguous available time in selected range.',
    );
    if (isOverloaded) {
      warnings.push(
        `${unscheduledTasks.filter((t) => t.reason.includes('Insufficient')).length} task(s) exceeded available capacity and were left unscheduled (BR-024).`,
      );
    }
    if (totalFreeMinutes === 0 && candidates.length > 0) {
      warnings.push('No available time windows are configured for the selected date range.');
    }

    return {
      startDate,
      endDate,
      proposedBlocks,
      unscheduledTasks,
      totalProposedMinutes,
      remainingCapacityMinutes,
      isOverloaded,
      warnings,
    };
  }

  applyProposal(input: IpcRequest<typeof IPC_CHANNELS.PLANNER_APPLY_PROPOSAL>): {
    appliedCount: number;
  } {
    if (input.approve !== true) {
      throw new AppError('CONFIRMATION_REQUIRED', 'Applying a generated plan requires approval.');
    }

    for (const block of input.blocks) {
      this.assertValidRange(block.startAt, block.endAt);
      const task = this.tasksRepository.findTaskById(block.taskId);
      if (!task) {
        throw new AppError('VALIDATION_ERROR', 'Proposal references a missing task.');
      }
      const conflicts = this.findConflictsForRange(block.startAt, block.endAt);
      if (conflicts.length > 0) {
        throw new AppError(
          'VALIDATION_ERROR',
          `Proposed block '${block.title}' conflicts with '${conflicts[0]?.targetTitle ?? 'existing schedule'}'.`,
        );
      }
    }

    const now = new Date().toISOString();
    const rows: TimeBlockRow[] = [];
    for (const block of input.blocks) {
      const plan = this.plannerRepository.ensureDailyPlan(
        block.startAt.slice(0, 10),
        () => randomUUID(),
        now,
      );
      rows.push({
        id: randomUUID(),
        taskId: block.taskId,
        planId: plan.id,
        title: block.title.trim(),
        startAt: block.startAt,
        endAt: block.endAt,
        isFixed: false,
        status: 'planned',
        createdAt: now,
        updatedAt: now,
      });
    }

    this.plannerRepository.createTimeBlocksBatch(rows);

    for (const block of input.blocks) {
      const task = this.tasksRepository.findTaskById(block.taskId);
      if (task && (task.status === 'inbox' || task.status === 'pending')) {
        this.tasksRepository.updateTask(
          task.id,
          { status: 'scheduled', updatedAt: now },
          {
            historyEntry: {
              id: randomUUID(),
              taskId: task.id,
              oldStatus: task.status,
              newStatus: 'scheduled',
              oldDueDate: task.dueDate,
              newDueDate: task.dueDate,
              reason: 'Approved weekly/daily planning proposal',
              createdAt: now,
            },
          },
        );
      }
    }

    return { appliedCount: rows.length };
  }

  getTodaySummary(): {
    todayDate: string;
    availableMinutes: number;
    plannedMinutes: number;
    todayBlocks: TimeBlockDetail[];
  } {
    const today = this.getToday();
    const overview = this.getOverview({ startDate: today, days: 1 });
    const day = overview.dayWorkloads[0];
    return {
      todayDate: today,
      availableMinutes: day?.availableMinutes ?? 0,
      plannedMinutes: day?.plannedMinutes ?? 0,
      todayBlocks: overview.timeBlocks,
    };
  }
}
