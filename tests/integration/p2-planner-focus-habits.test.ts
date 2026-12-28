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
import { FocusService } from '@main/services/focus.service';
import { GoalsService } from '@main/services/goals.service';
import { HabitsService } from '@main/services/habits.service';
import { LifeService } from '@main/services/life.service';
import { OverviewService } from '@main/services/overview.service';
import { PlannerService } from '@main/services/planner.service';
import { ProjectsService } from '@main/services/projects.service';
import { TasksService } from '@main/services/tasks.service';

const migrationsFolder = resolve('drizzle');
const TODAY = '2026-12-29'; // Tuesday (weekday 2)

describe('P2 planner, focus, and habits (integration)', () => {
  let tempDir: string;
  let handle: DatabaseHandle;
  let plannerService: PlannerService;
  let focusService: FocusService;
  let habitsService: HabitsService;
  let tasksService: TasksService;
  let overviewService: OverviewService;
  let currentNowMs: number;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'hayat-p2-'));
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

    const lifeService = new LifeService(lifeRepo, goalsRepo, tasksRepo);
    const goalsService = new GoalsService(goalsRepo, lifeRepo, () => TODAY);
    const projectsService = new ProjectsService(projectsRepo, goalsRepo, tasksRepo, () => TODAY);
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
    overviewService = new OverviewService(
      lifeService,
      goalsService,
      projectsService,
      tasksService,
      plannerService,
      focusService,
      habitsService,
    );
  });

  afterEach(() => {
    handle.close();
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('detects conflicts, identifies overload, and generates/applies proposals respecting fixed commitments', () => {
    // Set Tuesday (weekday 2) availability to 09:00-11:00 (120 mins)
    plannerService.setAvailabilityRule({
      weekday: 2,
      startTime: '09:00',
      endTime: '11:00',
      available: true,
    });
    // Set other weekdays off for deterministic 1-day window test
    plannerService.createCalendarEvent({
      title: 'Team Sync',
      startAt: `${TODAY}T09:00`,
      endAt: `${TODAY}T10:00`,
      isFixed: true,
    });

    // Time block overlapping fixed commitment must be rejected (BR-021)
    expect(() =>
      plannerService.createTimeBlock({
        title: 'Conflicting Work',
        startAt: `${TODAY}T09:30`,
        endAt: `${TODAY}T10:30`,
      }),
    ).toThrowError(expect.objectContaining({ code: 'VALIDATION_ERROR' }));

    const t1 = tasksService.createTask({
      title: 'High Priority Task',
      status: 'pending',
      priority: 'urgent',
      dueDate: TODAY,
      estimatedMinutes: 60,
    });
    const t2 = tasksService.createTask({
      title: 'Overflow Task',
      status: 'pending',
      priority: 'low',
      dueDate: '2026-12-30',
      estimatedMinutes: 90,
    });

    const proposal = plannerService.generateProposal({ startDate: TODAY, days: 1 });
    expect(proposal.proposedBlocks).toHaveLength(1);
    expect(proposal.proposedBlocks[0]?.taskId).toBe(t1.id);
    expect(proposal.proposedBlocks[0]?.startAt).toBe(`${TODAY}T10:00`);
    expect(proposal.proposedBlocks[0]?.endAt).toBe(`${TODAY}T11:00`);
    expect(proposal.isOverloaded).toBe(true);
    expect(proposal.unscheduledTasks.some((u) => u.taskId === t2.id)).toBe(true);

    const applied = plannerService.applyProposal({
      approve: true,
      blocks: proposal.proposedBlocks.map((b) => ({
        taskId: b.taskId,
        title: b.title,
        startAt: b.startAt,
        endAt: b.endAt,
      })),
    });
    expect(applied.appliedCount).toBe(1);

    const refreshedTask = tasksService.listTasks({ view: 'all' }).tasks.find((t) => t.id === t1.id);
    expect(refreshedTask?.status).toBe('scheduled');
    const overview = plannerService.getOverview({ startDate: TODAY, days: 1 });
    expect(overview.dayWorkloads[0]?.availableMinutes).toBe(60);
    expect(overview.dayWorkloads[0]?.plannedMinutes).toBe(60);
  });

  it('runs focus timer state machine, logs interruptions, and rolls actual minutes into tasks', () => {
    const task = tasksService.createTask({
      title: 'Implement Focus Engine',
      status: 'pending',
      estimatedMinutes: 30,
    });

    const started = focusService.startSession({
      taskId: task.id,
      targetMinutes: 25,
    });
    expect(started.status).toBe('active');
    expect(tasksService.listTasks({ view: 'all' }).tasks[0]?.status).toBe('in_progress');

    // Advance 10 minutes, pause
    currentNowMs += 10 * 60 * 1000;
    const paused = focusService.pauseSession(started.id);
    expect(paused.status).toBe('paused');
    expect(paused.accumulatedSeconds).toBe(600);

    // Log distraction while paused
    const withDistraction = focusService.logInterruption({
      sessionId: started.id,
      kind: 'distraction',
      reason: 'Checked phone',
    });
    expect(withDistraction.interruptions).toHaveLength(1);

    // Advance 5 minutes while paused (should not count), resume, advance 5 minutes, stop
    currentNowMs += 5 * 60 * 1000;
    focusService.resumeSession(started.id);
    currentNowMs += 5 * 60 * 1000;
    const completed = focusService.stopSession({
      sessionId: started.id,
      outcome: 'completed',
    });
    expect(completed.status).toBe('completed');
    expect(completed.durationMinutes).toBe(15);

    const updatedTask = tasksService.listTasks({ view: 'all' }).tasks.find((t) => t.id === task.id);
    expect(updatedTask?.actualMinutes).toBe(15);
  });

  it('tracks habits with recurrence-aware streaks and routines without duplicate daily logs', () => {
    const habit = habitsService.createHabit({
      name: 'Morning Reading',
      recurrenceRule: 'daily',
      targetValue: 15,
      unit: 'pages',
    });

    // Log yesterday and today
    habitsService.logHabit({ habitId: habit.id, logDate: '2026-12-28', completed: true });
    const loggedToday = habitsService.logHabit({
      habitId: habit.id,
      logDate: TODAY,
      completed: true,
    });
    // Upsert same date again should not duplicate logs
    const updatedToday = habitsService.logHabit({
      habitId: habit.id,
      logDate: TODAY,
      completed: true,
      value: 20,
    });
    expect(loggedToday.currentStreak).toBe(2);
    expect(updatedToday.todayValue).toBe(20);
    expect(updatedToday.recentLogs.filter((l) => l.logDate === TODAY)).toHaveLength(1);

    const routine = habitsService.createRoutine({
      name: 'Morning Routine',
      routineType: 'morning',
      habitIds: [habit.id],
    });
    expect(routine.totalCount).toBe(1);
    expect(routine.completedCount).toBe(1);

    const summary = overviewService.getSummary();
    expect(summary.counts.todayHabitsScheduled).toBe(1);
    expect(summary.counts.todayHabitsCompleted).toBe(1);
  });
});
