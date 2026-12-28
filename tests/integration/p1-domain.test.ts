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
const FIXED_TODAY = '2026-12-29';

describe('P1 core domain (integration)', () => {
  let tempDir: string;
  let handle: DatabaseHandle;
  let lifeService: LifeService;
  let goalsService: GoalsService;
  let projectsService: ProjectsService;
  let tasksService: TasksService;
  let overviewService: OverviewService;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'hayat-p1-'));
    handle = new DatabaseHandle(join(tempDir, 'hayat.db'));
    applyMigrations(handle, migrationsFolder);

    const lifeRepo = new LifeRepository(handle);
    const goalsRepo = new GoalsRepository(handle);
    const projectsRepo = new ProjectsRepository(handle);
    const tasksRepo = new TasksRepository(handle);
    const plannerRepo = new PlannerRepository(handle);
    const focusRepo = new FocusRepository(handle);
    const habitsRepo = new HabitsRepository(handle);

    lifeService = new LifeService(lifeRepo, goalsRepo, tasksRepo);
    goalsService = new GoalsService(goalsRepo, lifeRepo, () => FIXED_TODAY);
    projectsService = new ProjectsService(projectsRepo, goalsRepo, tasksRepo, () => FIXED_TODAY);
    tasksService = new TasksService(tasksRepo, lifeRepo, projectsRepo, () => FIXED_TODAY);
    const plannerService = new PlannerService(plannerRepo, tasksRepo, () => FIXED_TODAY);
    plannerService.initializeDefaults();
    const focusService = new FocusService(focusRepo, tasksRepo, () => FIXED_TODAY);
    const habitsService = new HabitsService(habitsRepo, lifeRepo, () => FIXED_TODAY);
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

  it('manages life areas, visions, goals, milestones, and delay detection', () => {
    const career = lifeService.createArea({
      name: 'Career',
      description: 'Software craftsmanship',
      importanceWeight: 3,
    });
    expect(() => lifeService.createArea({ name: 'career' })).toThrowError(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );

    const vision = lifeService.createVision({
      title: '2027 Direction',
      content: 'Build durable local-first tools.',
    });
    expect(lifeService.listVisions().visions).toHaveLength(1);
    lifeService.updateVision({ id: vision.id, content: 'Updated vision.' });
    expect(lifeService.listVisions().visions[0]?.content).toBe('Updated vision.');

    expect(() =>
      goalsService.createGoal({ lifeAreaId: 'non-existent', title: 'Invalid Goal' }),
    ).toThrowError(expect.objectContaining({ code: 'VALIDATION_ERROR' }));

    const delayedGoal = goalsService.createGoal({
      lifeAreaId: career.id,
      title: 'Ship Milestone 1',
      horizon: 'monthly',
      priority: 'high',
      targetDate: '2026-12-20',
    });
    expect(delayedGoal.isDelayed).toBe(true);
    expect(delayedGoal.progress).toBe(0);

    const withM1 = goalsService.createMilestone({ goalId: delayedGoal.id, title: 'Design schema' });
    const withM2 = goalsService.createMilestone({ goalId: delayedGoal.id, title: 'Write tests' });
    const firstMilestone = withM2.milestones[0];
    expect(firstMilestone).toBeDefined();
    if (!firstMilestone) {
      return;
    }

    const updatedGoal = goalsService.updateMilestone({
      id: firstMilestone.id,
      status: 'completed',
    });
    expect(updatedGoal.progress).toBe(50);

    const archivedGoal = goalsService.updateGoal({ id: delayedGoal.id, status: 'archived' });
    expect(archivedGoal.status).toBe('archived');
    expect(archivedGoal.milestones).toHaveLength(2);
    expect(withM1.id).toBe(delayedGoal.id);
  });

  it('links projects to goals, computes task progress, and enforces task rules', () => {
    const area = lifeService.createArea({ name: 'Education' });
    const goal = goalsService.createGoal({
      lifeAreaId: area.id,
      title: 'Master Systems Design',
      targetDate: '2027-03-01',
    });

    const project = projectsService.createProject({
      title: 'HAYAT Core',
      deadline: '2026-12-25',
      goalIds: [goal.id],
    });
    expect(project.linkedGoals).toHaveLength(1);
    expect(project.isDelayed).toBe(true);

    const t1 = tasksService.createTask({
      title: 'Read database chapters',
      status: 'inbox',
    });
    expect(t1.status).toBe('inbox');

    const organized = tasksService.updateTask({
      id: t1.id,
      status: 'pending',
      lifeAreaId: area.id,
      projectId: project.id,
      dueDate: '2026-12-28',
      estimatedMinutes: 60,
      tagNames: ['study', 'core'],
    });
    expect(organized.isOverdue).toBe(true);
    expect(organized.tags.map((t) => t.name)).toEqual(['core', 'study']);

    const postponed = tasksService.postponeTask({
      id: t1.id,
      newDueDate: '2027-01-03',
      reason: 'Need extra lab time',
    });
    expect(postponed.status).toBe('postponed');
    expect(postponed.dueDate).toBe('2027-01-03');
    expect(postponed.originalDueDate).toBe('2026-12-28');
    expect(postponed.history[0]?.reason).toBe('Need extra lab time');

    const t2 = tasksService.createTask({
      title: 'Write architecture notes',
      status: 'pending',
      projectId: project.id,
      lifeAreaId: area.id,
    });

    // Dependencies: t2 depends on t1; adding t1 -> t2 must fail as circular.
    tasksService.addDependency({ taskId: t2.id, dependsOnTaskId: t1.id });
    expect(() =>
      tasksService.addDependency({ taskId: t1.id, dependsOnTaskId: t2.id }),
    ).toThrowError(expect.objectContaining({ code: 'VALIDATION_ERROR' }));

    // Cannot complete t2 while t1 is incomplete
    expect(() => tasksService.updateTask({ id: t2.id, status: 'completed' })).toThrowError(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );

    tasksService.updateTask({ id: t1.id, status: 'completed' });
    const refreshedProject = projectsService.listProjects().projects[0];
    expect(refreshedProject?.completedTasks).toBe(1);
    expect(refreshedProject?.totalTasks).toBe(2);
    expect(refreshedProject?.progress).toBe(50);

    tasksService.updateTask({ id: t2.id, status: 'completed' });
    const summary = overviewService.getSummary();
    expect(summary.counts.activeLifeAreas).toBe(1);
    expect(summary.counts.activeGoals).toBe(1);
    expect(summary.counts.activeProjects).toBe(1);
    expect(summary.counts.completedTasks).toBe(2);
  });
});
