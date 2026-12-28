import type { OverviewSummary } from '@shared/ipc/contracts';
import type { GoalsService } from './goals.service';
import type { LifeService } from './life.service';
import type { ProjectsService } from './projects.service';
import type { TasksService } from './tasks.service';

export class OverviewService {
  constructor(
    private readonly lifeService: LifeService,
    private readonly goalsService: GoalsService,
    private readonly projectsService: ProjectsService,
    private readonly tasksService: TasksService,
  ) {}

  getSummary(): OverviewSummary {
    const { areas } = this.lifeService.listAreas(false);
    const { goals } = this.goalsService.listGoals({ includeArchived: false });
    const { projects } = this.projectsService.listProjects({ includeArchived: false });
    const { tasks } = this.tasksService.listTasks({ view: 'all' });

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

    return {
      counts: {
        activeLifeAreas: areas.length,
        activeGoals: activeGoals.length,
        delayedGoals: delayedGoals.length,
        activeProjects: activeProjects.length,
        inboxTasks: inboxTasks.length,
        openTasks: openTasks.length,
        overdueTasks: overdueTasks.length,
        completedTasks: completedTasks.length,
      },
      lifeAreas: areas,
      activeGoals: activeGoals.slice(0, 6),
      activeProjects: activeProjects.slice(0, 6),
      overdueTasks: overdueTasks.slice(0, 6),
      upcomingTasks,
    };
  }
}
