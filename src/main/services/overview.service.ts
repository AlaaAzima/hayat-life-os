import type { OverviewSummary } from '@shared/ipc/contracts';
import type { FocusService } from './focus.service';
import type { GoalsService } from './goals.service';
import type { HabitsService } from './habits.service';
import type { LifeService } from './life.service';
import type { PlannerService } from './planner.service';
import type { ProjectsService } from './projects.service';
import type { TasksService } from './tasks.service';

export class OverviewService {
  constructor(
    private readonly lifeService: LifeService,
    private readonly goalsService: GoalsService,
    private readonly projectsService: ProjectsService,
    private readonly tasksService: TasksService,
    private readonly plannerService: PlannerService,
    private readonly focusService: FocusService,
    private readonly habitsService: HabitsService,
  ) {}

  getSummary(): OverviewSummary {
    const { areas } = this.lifeService.listAreas(false);
    const { goals } = this.goalsService.listGoals({ includeArchived: false });
    const { projects } = this.projectsService.listProjects({ includeArchived: false });
    const { tasks } = this.tasksService.listTasks({ view: 'all' });
    const plannerToday = this.plannerService.getTodaySummary();
    const focusState = this.focusService.getState({ date: plannerToday.todayDate });
    const habitsState = this.habitsService.listHabits({ date: plannerToday.todayDate });

    const activeGoals = goals.filter((goal) => goal.status === 'active');
    const delayedGoals = activeGoals.filter((goal) => goal.isDelayed);
    const activeProjects = projects.filter(
      (project) => project.status === 'active' || project.status === 'planned',
    );
    const inboxTasks = tasks.filter((task) => task.status === 'inbox');
    const openTasks = tasks.filter(
      (task) => task.status !== 'completed' && task.status !== 'cancelled',
    );
    const overdueTasks = openTasks.filter((task) => task.isOverdue);
    const completedTasks = tasks.filter((task) => task.status === 'completed');
    const upcomingTasks = openTasks
      .filter((task) => task.dueDate !== null && !task.isOverdue)
      .sort((a, b) => (a.dueDate ?? '').localeCompare(b.dueDate ?? ''))
      .slice(0, 6);

    const todayHabits = habitsState.habits.filter((h) => h.isScheduledToday);
    const todayHabitsCompleted = todayHabits.filter((h) => h.todayCompleted).length;

    return {
      todayDate: plannerToday.todayDate,
      counts: {
        activeLifeAreas: areas.length,
        activeGoals: activeGoals.length,
        delayedGoals: delayedGoals.length,
        activeProjects: activeProjects.length,
        inboxTasks: inboxTasks.length,
        openTasks: openTasks.length,
        overdueTasks: overdueTasks.length,
        completedTasks: completedTasks.length,
        todayAvailableMinutes: plannerToday.availableMinutes,
        todayPlannedMinutes: plannerToday.plannedMinutes,
        todayFocusMinutes: focusState.todayMinutes,
        todayHabitsScheduled: todayHabits.length,
        todayHabitsCompleted,
      },
      lifeAreas: areas,
      activeGoals: activeGoals.slice(0, 6),
      activeProjects: activeProjects.slice(0, 6),
      overdueTasks: overdueTasks.slice(0, 6),
      upcomingTasks,
      todayTimeBlocks: plannerToday.todayBlocks,
      todayHabits,
      activeFocusSession: focusState.currentSession,
    };
  }
}
