import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DatabaseHandle } from '@main/db/connection';
import { applyMigrations } from '@main/db/migrate';
import { FocusRepository } from '@main/repositories/focus.repository';
import { GoalsRepository } from '@main/repositories/goals.repository';
import { HabitsRepository } from '@main/repositories/habits.repository';
import { LifeRepository } from '@main/repositories/life.repository';
import { PlannerRepository } from '@main/repositories/planner.repository';
import { ProjectsRepository } from '@main/repositories/projects.repository';
import { TasksRepository } from '@main/repositories/tasks.repository';
import { AnalyticsService } from '@main/services/analytics.service';
import { FocusService } from '@main/services/focus.service';
import { GoalsService } from '@main/services/goals.service';
import { HabitsService } from '@main/services/habits.service';
import { LifeService } from '@main/services/life.service';
import { PlannerService } from '@main/services/planner.service';
import { ProjectsService } from '@main/services/projects.service';
import { TasksService } from '@main/services/tasks.service';

const migrationsFolder = resolve('drizzle');
const TODAY = '2026-12-29';

describe('P3 analytics and insights (integration)', () => {
  let tempDir: string;
  let handle: DatabaseHandle;
  let lifeService: LifeService;
  let goalsService: GoalsService;
  let projectsService: ProjectsService;
  let tasksService: TasksService;
  let plannerService: PlannerService;
  let focusService: FocusService;
  let habitsService: HabitsService;
  let analyticsService: AnalyticsService;
  let currentNowMs: number;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'hayat-p3-'));
    handle = new DatabaseHandle(join(tempDir, 'hayat.db'));
    applyMigrations(handle, migrationsFolder);
    currentNowMs = new Date('2026-12-29T09:00:00.000Z').getTime();

    const lifeRepo = new LifeRepository(handle);
    const goalsRepo = new GoalsRepository(handle);
    const projectsRepo = new ProjectsRepository(handle);
    const tasksRepo = new TasksRepository(handle);
    const plannerRepo = new PlannerRepository(handle);
    const focusRepo = new FocusRepository(handle);
    const habitsRepo = new HabitsRepository(handle);

    lifeService = new LifeService(lifeRepo, goalsRepo, tasksRepo);
    goalsService = new GoalsService(goalsRepo, lifeRepo, () => TODAY);
    projectsService = new ProjectsService(projectsRepo, goalsRepo, tasksRepo, () => TODAY);
    tasksService = new TasksService(tasksRepo, lifeRepo, projectsRepo, () => TODAY);
    plannerService = new PlannerService(plannerRepo, tasksRepo, () => TODAY);
    plannerService.initializeDefaults();
    focusService = new FocusService(
      focusRepo,
      tasksRepo,
      () => TODAY,
      () => new Date(currentNowMs),
    );
    habitsService = new HabitsService(habitsRepo, lifeRepo, () => TODAY);

    analyticsService = new AnalyticsService(
      lifeRepo,
      goalsRepo,
      projectsRepo,
      tasksRepo,
      plannerRepo,
      focusRepo,
      habitsRepo,
      goalsService,
      projectsService,
      habitsService,
      () => TODAY,
    );
  });

  afterEach(() => {
    handle.close();
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('flags insufficient data cleanly when database has few or zero records (FR-164)', () => {
    const emptyReport = analyticsService.getReport({
      startDate: '2026-12-23',
      endDate: TODAY,
    });
    expect(emptyReport.dataQuality.isSufficient).toBe(false);
    expect(emptyReport.dataQuality.totalRecordsCount).toBe(0);
    expect(emptyReport.dataQuality.warnings[0]).toContain('No activity records');

    expect(() =>
      analyticsService.getReport({ startDate: '2026-12-29', endDate: '2026-12-20' }),
    ).toThrowError(expect.objectContaining({ code: 'VALIDATION_ERROR' }));
  });

  it('aggregates life balance, planned vs actual, habits, overdue stats, and lifeAreaId filters from real SQLite data', () => {
    const career = lifeService.createArea({ name: 'Career', importanceWeight: 4 });
    const health = lifeService.createArea({ name: 'Health', importanceWeight: 3 });

    const goal = goalsService.createGoal({
      lifeAreaId: career.id,
      title: 'Ship HAYAT',
      targetDate: '2026-12-31',
    });
    const project = projectsService.createProject({
      title: 'Core Desktop',
      goalIds: [goal.id],
    });

    const t1 = tasksService.createTask({
      title: 'Build Analytics',
      lifeAreaId: career.id,
      projectId: project.id,
      priority: 'high',
      status: 'pending',
      estimatedMinutes: 60,
    });
    const t2 = tasksService.createTask({
      title: 'Overdue Health Checkup',
      lifeAreaId: health.id,
      priority: 'urgent',
      status: 'pending',
      dueDate: '2026-12-20',
    });

    // Planned block 60m + focus session 30m for Career
    plannerService.createTimeBlock({
      taskId: t1.id,
      title: 'Analytics Deep Work',
      startAt: `${TODAY}T09:00`,
      endAt: `${TODAY}T10:00`,
    });
    const session = focusService.startSession({ taskId: t1.id, targetMinutes: 30 });
    currentNowMs += 30 * 60 * 1000;
    focusService.stopSession({ sessionId: session.id, outcome: 'completed' });
    tasksService.updateTask({ id: t1.id, status: 'completed' });

    // Habit logs across 3 distinct days so activeDaysCount reaches 3
    const habit = habitsService.createHabit({
      name: 'Workout',
      lifeAreaId: health.id,
      recurrenceRule: 'daily',
    });
    habitsService.logHabit({ habitId: habit.id, logDate: '2026-12-27', completed: true });
    habitsService.logHabit({ habitId: habit.id, logDate: '2026-12-28', completed: true });
    habitsService.logHabit({ habitId: habit.id, logDate: TODAY, completed: true });

    const fullReport = analyticsService.getReport({
      startDate: '2026-12-27',
      endDate: TODAY,
    });
    expect(fullReport.dataQuality.isSufficient).toBe(true);
    expect(fullReport.dataQuality.activeDaysCount).toBe(3);
    expect(fullReport.summary.totalPlannedMinutes).toBe(60);
    expect(fullReport.summary.totalActualFocusMinutes).toBe(30);
    expect(fullReport.summary.planAdherenceRate).toBe(50);
    expect(fullReport.summary.tasksCompletedCount).toBe(1);
    expect(fullReport.overdueStats.totalOverdue).toBe(1);
    expect(fullReport.overdueStats.byPriority.urgent).toBe(1);
    expect(fullReport.overdueStats.topOverdue[0]?.id).toBe(t2.id);
    expect(fullReport.monthlyReport.focusHours).toBe(0.5);
    expect(fullReport.monthlyReport.topLifeAreaName).toBe('Career');

    // Filtered by Health area only
    const healthReport = analyticsService.getReport({
      startDate: '2026-12-27',
      endDate: TODAY,
      lifeAreaId: health.id,
    });
    expect(healthReport.lifeAreaBreakdown).toHaveLength(1);
    expect(healthReport.lifeAreaBreakdown[0]?.name).toBe('Health');
    expect(healthReport.summary.tasksCompletedCount).toBe(0);
    expect(healthReport.overdueStats.totalOverdue).toBe(1);
    expect(healthReport.habitConsistency).toHaveLength(1);
  });
});
