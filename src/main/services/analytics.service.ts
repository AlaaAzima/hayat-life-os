import type {
  AnalyticsDailyPoint,
  AnalyticsLifeAreaRow,
  AnalyticsReport,
  IpcRequest,
} from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { AppError } from '../db/errors';
import type { FocusRepository } from '../repositories/focus.repository';
import type { GoalsRepository } from '../repositories/goals.repository';
import type { HabitsRepository } from '../repositories/habits.repository';
import type { LifeRepository } from '../repositories/life.repository';
import type { PlannerRepository } from '../repositories/planner.repository';
import type { ProjectsRepository } from '../repositories/projects.repository';
import type { TasksRepository } from '../repositories/tasks.repository';
import type { WellbeingRepository } from '../repositories/wellbeing.repository';
import {
  addDaysToIsoDate,
  formatLocalIsoDate,
  getWeekdayForIsoDate,
  parseLocalDateTimeToEpochMinutes,
} from './date-utils';
import type { GoalsService } from './goals.service';
import type { HabitsService } from './habits.service';
import type { ProjectsService } from './projects.service';

function enumerateDates(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  let current = startDate;
  while (current <= endDate && dates.length < 366) {
    dates.push(current);
    current = addDaysToIsoDate(current, 1);
  }
  return dates;
}

function parseDaysJson(raw: string): Set<number> {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((d): d is number => typeof d === 'number' && d >= 0 && d <= 6));
    }
  } catch {
    // fallback below
  }
  return new Set([0, 1, 2, 3, 4, 5, 6]);
}

function formatMonthLabel(isoDate: string): string {
  const [y, m] = isoDate.split('-');
  return `${y}-${m}`;
}

export class AnalyticsService {
  constructor(
    private readonly lifeRepository: LifeRepository,
    private readonly goalsRepository: GoalsRepository,
    private readonly projectsRepository: ProjectsRepository,
    private readonly tasksRepository: TasksRepository,
    private readonly plannerRepository: PlannerRepository,
    private readonly focusRepository: FocusRepository,
    private readonly habitsRepository: HabitsRepository,
    private readonly goalsService: GoalsService,
    private readonly projectsService: ProjectsService,
    private readonly habitsService: HabitsService,
    private readonly getToday: () => string = () => formatLocalIsoDate(),
    private readonly wellbeingRepository?: WellbeingRepository,
  ) {}

  getReport(input: IpcRequest<typeof IPC_CHANNELS.ANALYTICS_GET_REPORT>): AnalyticsReport {
    const { startDate, endDate } = input;
    if (endDate < startDate) {
      throw new AppError('VALIDATION_ERROR', 'Analytics end date must be on or after start date.');
    }

    const dates = enumerateDates(startDate, endDate);
    if (dates.length > 365) {
      throw new AppError('VALIDATION_ERROR', 'Analytics date range cannot exceed 365 days.');
    }

    const filterAreaId = input.lifeAreaId ?? null;
    const allAreas = this.lifeRepository.listAreas(true);
    if (filterAreaId && !allAreas.some((a) => a.id === filterAreaId)) {
      throw new AppError('NOT_FOUND', 'Selected life area does not exist.');
    }
    const targetAreas = filterAreaId
      ? allAreas.filter((a) => a.id === filterAreaId)
      : allAreas.filter((a) => a.status === 'active');

    const today = this.getToday();
    const { goals } = this.goalsService.listGoals({
      ...(filterAreaId ? { lifeAreaId: filterAreaId } : {}),
      includeArchived: false,
    });
    const { projects } = this.projectsService.listProjects({ includeArchived: false });

    const areaGoalIds = new Set(goals.map((g) => g.id));
    const filteredProjects = filterAreaId
      ? projects.filter((p) => p.linkedGoals.some((g) => areaGoalIds.has(g.id)))
      : projects;

    const allTasks = this.tasksRepository.listTasks();
    const filteredTasks = filterAreaId
      ? allTasks.filter((t) => t.lifeAreaId === filterAreaId)
      : allTasks;
    const taskById = new Map(allTasks.map((t) => [t.id, t]));

    const boundStart = `${startDate}T00:00`;
    const boundEndExclusive = `${addDaysToIsoDate(endDate, 1)}T00:00`;
    const rawBlocks = this.plannerRepository
      .listTimeBlocksInRange(boundStart, boundEndExclusive)
      .filter((b) => b.status !== 'cancelled');
    const filteredBlocks = filterAreaId
      ? rawBlocks.filter((b) => {
          if (!b.taskId) {
            return false;
          }
          return taskById.get(b.taskId)?.lifeAreaId === filterAreaId;
        })
      : rawBlocks;

    const allSessions = this.focusRepository.listSessions(500);
    const rangeSessions = allSessions.filter((s) => {
      const sDate = s.startedAt.slice(0, 10);
      if (sDate < startDate || sDate > endDate) {
        return false;
      }
      if (!filterAreaId) {
        return true;
      }
      if (!s.taskId) {
        return false;
      }
      return taskById.get(s.taskId)?.lifeAreaId === filterAreaId;
    });
    const interruptions = this.focusRepository.listInterruptionsBySessionIds(
      rangeSessions.map((s) => s.id),
    );

    const habitRows = this.habitsRepository
      .listHabits(false)
      .filter((h) => (!filterAreaId ? true : h.lifeAreaId === filterAreaId));
    const habitLogs = this.habitsRepository
      .listLogsByHabitIds(habitRows.map((h) => h.id))
      .filter((l) => l.logDate >= startDate && l.logDate <= endDate);

    // Build daily series
    const dailyMap = new Map<string, AnalyticsDailyPoint>();
    for (const date of dates) {
      dailyMap.set(date, {
        date,
        plannedMinutes: 0,
        actualFocusMinutes: 0,
        completedTasks: 0,
        scheduledHabits: 0,
        completedHabits: 0,
        screenTimeMinutes: 0,
      });
    }

    const screenTimeLogs = this.wellbeingRepository
      ? this.wellbeingRepository
          .listScreenTimeLogs()
          .filter((l) => l.logDate >= startDate && l.logDate <= endDate)
      : [];
    const distractionsInRange = this.wellbeingRepository
      ? this.wellbeingRepository
          .listDistractions()
          .filter((d) => d.logDate >= startDate && d.logDate <= endDate)
      : [];
    const phoneFreeInRange = this.wellbeingRepository
      ? this.wellbeingRepository.listPhoneFreeSessions(200).filter((s) => {
          if (s.status !== 'completed') return false;
          const d = formatLocalIsoDate(new Date(s.startedAt));
          return d >= startDate && d <= endDate;
        })
      : [];

    for (const log of screenTimeLogs) {
      const point = dailyMap.get(log.logDate);
      if (point) {
        dailyMap.set(log.logDate, {
          ...point,
          screenTimeMinutes: point.screenTimeMinutes + log.durationMinutes,
        });
      }
    }

    for (const block of filteredBlocks) {
      const date = block.startAt.slice(0, 10);
      const point = dailyMap.get(date);
      if (!point) {
        continue;
      }
      const mins = Math.max(
        0,
        parseLocalDateTimeToEpochMinutes(block.endAt) -
          parseLocalDateTimeToEpochMinutes(block.startAt),
      );
      dailyMap.set(date, {
        ...point,
        plannedMinutes: point.plannedMinutes + mins,
      });
    }

    for (const session of rangeSessions) {
      const date = session.startedAt.slice(0, 10);
      const point = dailyMap.get(date);
      if (!point) {
        continue;
      }
      dailyMap.set(date, {
        ...point,
        actualFocusMinutes: point.actualFocusMinutes + session.durationMinutes,
      });
    }

    for (const task of filteredTasks) {
      if (task.completedAt) {
        const cDate = task.completedAt.slice(0, 10);
        const point = dailyMap.get(cDate);
        if (point) {
          dailyMap.set(cDate, {
            ...point,
            completedTasks: point.completedTasks + 1,
          });
        }
      }
    }

    const logsByHabitDate = new Map(habitLogs.map((l) => [`${l.habitId}:${l.logDate}`, l]));
    const habitScheduledCounts = new Map<string, number>();
    const habitCompletedCounts = new Map<string, number>();

    for (const habit of habitRows) {
      const daySet = parseDaysJson(habit.recurrenceDays);
      const createdDate = habit.createdAt.slice(0, 10);
      let scheduled = 0;
      let completed = 0;
      for (const date of dates) {
        if (!daySet.has(getWeekdayForIsoDate(date))) {
          continue;
        }
        const log = logsByHabitDate.get(`${habit.id}:${date}`);
        if (date >= createdDate || log !== undefined) {
          scheduled++;
          const point = dailyMap.get(date);
          if (point) {
            dailyMap.set(date, {
              ...point,
              scheduledHabits: point.scheduledHabits + 1,
              completedHabits: point.completedHabits + (log?.completed ? 1 : 0),
            });
          }
          if (log?.completed) {
            completed++;
          }
        }
      }
      habitScheduledCounts.set(habit.id, scheduled);
      habitCompletedCounts.set(habit.id, completed);
    }

    const dailySeries = dates.map((d) => dailyMap.get(d)!);

    // Life area distribution (FR-158)
    const rawAreaRows = targetAreas.map((area) => {
      const areaGoals = goals.filter((g) => g.lifeAreaId === area.id);
      const avgGoal =
        areaGoals.length > 0
          ? Math.round(areaGoals.reduce((sum, g) => sum + g.progress, 0) / areaGoals.length)
          : 0;
      const areaTasks = filteredTasks.filter((t) => t.lifeAreaId === area.id);
      const openTasks = areaTasks.filter(
        (t) => t.status !== 'completed' && t.status !== 'cancelled',
      ).length;
      const completedTasks = areaTasks.filter(
        (t) =>
          t.status === 'completed' &&
          t.completedAt !== null &&
          t.completedAt.slice(0, 10) >= startDate &&
          t.completedAt.slice(0, 10) <= endDate,
      ).length;
      const focusMinutes = rangeSessions
        .filter((s) => s.taskId && taskById.get(s.taskId)?.lifeAreaId === area.id)
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      const plannedMinutes = filteredBlocks
        .filter((b) => b.taskId && taskById.get(b.taskId)?.lifeAreaId === area.id)
        .reduce(
          (sum, b) =>
            sum +
            Math.max(
              0,
              parseLocalDateTimeToEpochMinutes(b.endAt) -
                parseLocalDateTimeToEpochMinutes(b.startAt),
            ),
          0,
        );
      return {
        lifeAreaId: area.id,
        name: area.name,
        importanceWeight: area.importanceWeight,
        goalCount: areaGoals.length,
        averageGoalProgress: avgGoal,
        openTasks,
        completedTasks,
        focusMinutes,
        plannedMinutes,
      };
    });

    const totalAreaEffort = rawAreaRows.reduce(
      (sum, row) => sum + row.focusMinutes + row.plannedMinutes + row.completedTasks * 30,
      0,
    );
    const lifeAreaBreakdown: AnalyticsLifeAreaRow[] = rawAreaRows.map((row) => {
      const effort = row.focusMinutes + row.plannedMinutes + row.completedTasks * 30;
      const attentionSharePercent =
        totalAreaEffort > 0 ? Math.round((effort / totalAreaEffort) * 100) : 0;
      return { ...row, attentionSharePercent };
    });

    // Summary metrics
    const totalPlannedMinutes = dailySeries.reduce((sum, d) => sum + d.plannedMinutes, 0);
    const totalActualFocusMinutes = dailySeries.reduce((sum, d) => sum + d.actualFocusMinutes, 0);
    const tasksCreatedCount = filteredTasks.filter(
      (t) => t.createdAt.slice(0, 10) >= startDate && t.createdAt.slice(0, 10) <= endDate,
    ).length;
    const tasksCompletedInRange = filteredTasks.filter(
      (t) =>
        t.status === 'completed' &&
        t.completedAt !== null &&
        t.completedAt.slice(0, 10) >= startDate &&
        t.completedAt.slice(0, 10) <= endDate,
    );
    const totalTaskActualMinutes = tasksCompletedInRange.reduce(
      (sum, t) => sum + t.actualMinutes,
      0,
    );
    const planAdherenceRate =
      totalPlannedMinutes > 0
        ? Math.min(200, Math.round((totalActualFocusMinutes / totalPlannedMinutes) * 100))
        : 0;

    const overdueTasks = filteredTasks.filter(
      (t) =>
        t.dueDate !== null &&
        t.dueDate < today &&
        t.status !== 'completed' &&
        t.status !== 'cancelled',
    );
    const areaNameById = new Map(allAreas.map((a) => [a.id, a.name]));

    const delayedGoalsCount = goals.filter((g) => g.isDelayed).length;
    const averageGoalProgress =
      goals.length > 0
        ? Math.round(goals.reduce((sum, g) => sum + g.progress, 0) / goals.length)
        : 0;
    const delayedProjectsCount = filteredProjects.filter((p) => p.isDelayed).length;
    const averageProjectProgress =
      filteredProjects.length > 0
        ? Math.round(
            filteredProjects.reduce((sum, p) => sum + p.progress, 0) / filteredProjects.length,
          )
        : 0;

    const hydratedHabits = this.habitsService
      .listHabits({ date: endDate, includeArchived: false })
      .habits.filter((h) => (!filterAreaId ? true : h.lifeAreaId === filterAreaId));

    const habitConsistency = hydratedHabits.map((h) => {
      const scheduledCount = habitScheduledCounts.get(h.id) ?? 0;
      const completedCount = habitCompletedCounts.get(h.id) ?? 0;
      const completionRate =
        scheduledCount > 0 ? Math.round((completedCount / scheduledCount) * 100) : 0;
      return {
        id: h.id,
        name: h.name,
        recurrenceRule: h.recurrenceRule,
        scheduledCount,
        completedCount,
        completionRate,
        currentStreak: h.currentStreak,
        bestStreak: h.bestStreak,
      };
    });

    const totalScheduledHabits = habitConsistency.reduce((sum, h) => sum + h.scheduledCount, 0);
    const totalCompletedHabits = habitConsistency.reduce((sum, h) => sum + h.completedCount, 0);
    const habitCompletionRate =
      totalScheduledHabits > 0
        ? Math.round((totalCompletedHabits / totalScheduledHabits) * 100)
        : 0;

    // Monthly growth report (for the month of endDate, FR-163)
    const monthPrefix = endDate.slice(0, 7);
    const monthTasksCompleted = filteredTasks.filter(
      (t) =>
        t.status === 'completed' &&
        t.completedAt !== null &&
        t.completedAt.slice(0, 7) === monthPrefix,
    ).length;
    const monthMilestonesCompleted = goals
      .flatMap((g) => g.milestones)
      .filter((m) => m.status === 'completed' && m.updatedAt.slice(0, 7) === monthPrefix).length;
    const monthFocusMinutes = allSessions
      .filter((s) => {
        if (s.startedAt.slice(0, 7) !== monthPrefix) {
          return false;
        }
        if (!filterAreaId) {
          return true;
        }
        return s.taskId ? taskById.get(s.taskId)?.lifeAreaId === filterAreaId : false;
      })
      .reduce((sum, s) => sum + s.durationMinutes, 0);
    const monthHabitCheckIns = this.habitsRepository
      .listLogsByHabitIds(habitRows.map((h) => h.id))
      .filter((l) => l.completed && l.logDate.slice(0, 7) === monthPrefix).length;

    const sortedByAttention = [...lifeAreaBreakdown].sort(
      (a, b) => b.attentionSharePercent - a.attentionSharePercent,
    );
    const topLifeAreaName =
      sortedByAttention[0] && sortedByAttention[0].attentionSharePercent > 0
        ? sortedByAttention[0].name
        : null;
    const attentionNeededAreaName =
      lifeAreaBreakdown.length > 1
        ? ([...lifeAreaBreakdown].sort(
            (a, b) => a.attentionSharePercent - b.attentionSharePercent,
          )[0]?.name ?? null)
        : null;

    // Data quality & sufficiency checks (FR-164)
    const activeDaysCount = dailySeries.filter(
      (d) =>
        d.plannedMinutes > 0 ||
        d.actualFocusMinutes > 0 ||
        d.completedTasks > 0 ||
        d.completedHabits > 0,
    ).length;
    const totalRecordsCount =
      filteredBlocks.length +
      rangeSessions.length +
      tasksCompletedInRange.length +
      habitLogs.filter((l) => l.completed).length;

    const warnings: string[] = [];
    if (totalRecordsCount === 0) {
      warnings.push(
        'No activity records exist in the selected range. Log tasks, focus sessions, time blocks, or habits to generate meaningful insights.',
      );
    } else if (activeDaysCount < 3 || totalRecordsCount < 5) {
      warnings.push(
        `Limited sample size (${activeDaysCount} active day(s), ${totalRecordsCount} recorded item(s)). Trends should be treated as preliminary until more activity is logged.`,
      );
    }
    if (totalPlannedMinutes === 0 && totalActualFocusMinutes > 0) {
      warnings.push(
        'Planned time blocks are empty for this range, so plan adherence cannot be computed reliably.',
      );
    }

    return {
      startDate,
      endDate,
      lifeAreaId: filterAreaId,
      dataQuality: {
        isSufficient: activeDaysCount >= 3 && totalRecordsCount >= 5,
        activeDaysCount,
        totalRecordsCount,
        warnings,
      },
      summary: {
        totalPlannedMinutes,
        totalActualFocusMinutes,
        totalTaskActualMinutes,
        planAdherenceRate,
        tasksCreatedCount,
        tasksCompletedCount: tasksCompletedInRange.length,
        overdueTasksCount: overdueTasks.length,
        averageGoalProgress,
        delayedGoalsCount,
        averageProjectProgress,
        delayedProjectsCount,
        habitCompletionRate,
        totalFocusSessions: rangeSessions.length,
        totalInterruptions: interruptions.length,
      },
      dailySeries,
      lifeAreaBreakdown,
      goalProgress: goals.map((g) => ({
        id: g.id,
        title: g.title,
        lifeAreaName: g.lifeAreaName,
        horizon: g.horizon,
        status: g.status,
        progress: g.progress,
        isDelayed: g.isDelayed,
      })),
      projectProgress: filteredProjects.map((p) => ({
        id: p.id,
        title: p.title,
        status: p.status,
        progress: p.progress,
        totalTasks: p.totalTasks,
        completedTasks: p.completedTasks,
        isDelayed: p.isDelayed,
      })),
      habitConsistency,
      overdueStats: {
        totalOverdue: overdueTasks.length,
        byPriority: {
          urgent: overdueTasks.filter((t) => t.priority === 'urgent').length,
          high: overdueTasks.filter((t) => t.priority === 'high').length,
          medium: overdueTasks.filter((t) => t.priority === 'medium').length,
          low: overdueTasks.filter((t) => t.priority === 'low').length,
        },
        topOverdue: overdueTasks.slice(0, 6).map((t) => ({
          id: t.id,
          title: t.title,
          dueDate: t.dueDate ?? '',
          priority: t.priority,
          lifeAreaName: t.lifeAreaId ? (areaNameById.get(t.lifeAreaId) ?? null) : null,
        })),
      },
      monthlyReport: {
        monthLabel: formatMonthLabel(endDate),
        completedTasks: monthTasksCompleted,
        completedMilestones: monthMilestonesCompleted,
        focusHours: Number((monthFocusMinutes / 60).toFixed(1)),
        habitCheckIns: monthHabitCheckIns,
        topLifeAreaName,
        attentionNeededAreaName,
      },
      screenTimeSummary: {
        totalMinutes: screenTimeLogs.reduce((acc, l) => acc + l.durationMinutes, 0),
        recordedMinutes: screenTimeLogs
          .filter((l) => l.measurementKind === 'recorded')
          .reduce((acc, l) => acc + l.durationMinutes, 0),
        estimatedMinutes: screenTimeLogs
          .filter((l) => l.measurementKind === 'estimated')
          .reduce((acc, l) => acc + l.durationMinutes, 0),
        manualMinutes: screenTimeLogs
          .filter((l) => l.source === 'manual')
          .reduce((acc, l) => acc + l.durationMinutes, 0),
        importedMinutes: screenTimeLogs
          .filter((l) => l.source === 'imported')
          .reduce((acc, l) => acc + l.durationMinutes, 0),
        phoneFreeMinutes: phoneFreeInRange.reduce((acc, s) => acc + s.actualMinutes, 0),
        distractionCount: distractionsInRange.length,
      },
    };
  }
}
