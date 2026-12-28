import { randomUUID } from 'node:crypto';
import type { IpcRequest, ProjectDetail } from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { AppError } from '../db/errors';
import type { GoalsRepository } from '../repositories/goals.repository';
import type { ProjectRow, ProjectsRepository } from '../repositories/projects.repository';
import type { TasksRepository } from '../repositories/tasks.repository';
import { formatLocalIsoDate } from './date-utils';

export class ProjectsService {
  constructor(
    private readonly projectsRepository: ProjectsRepository,
    private readonly goalsRepository: GoalsRepository,
    private readonly tasksRepository: TasksRepository,
    private readonly getToday: () => string = () => formatLocalIsoDate(),
  ) {}

  private validateGoalIds(goalIds: readonly string[]): string[] {
    const unique = [...new Set(goalIds)];
    for (const goalId of unique) {
      if (!this.goalsRepository.findGoalById(goalId)) {
        throw new AppError('VALIDATION_ERROR', 'One or more linked goals do not exist.');
      }
    }
    return unique;
  }

  private hydrateProjects(rows: readonly ProjectRow[]): ProjectDetail[] {
    if (rows.length === 0) {
      return [];
    }
    const projectIds = rows.map((row) => row.id);
    const linkedGoals = this.projectsRepository.listLinkedGoalsByProjectIds(projectIds);
    const milestones = this.projectsRepository.listMilestonesByProjectIds(projectIds);
    const allTasks = this.tasksRepository.listTasks();
    const today = this.getToday();

    return rows.map((row) => {
      const projectTasks = allTasks.filter(
        (task) => task.projectId === row.id && task.status !== 'cancelled',
      );
      const completedTasks = projectTasks.filter((task) => task.status === 'completed').length;
      const rowMilestones = milestones.filter((m) => m.projectId === row.id);
      const completedMilestones = rowMilestones.filter((m) => m.status === 'completed').length;

      let progress = 0;
      if (projectTasks.length > 0) {
        progress = Math.round((completedTasks / projectTasks.length) * 100);
      } else if (rowMilestones.length > 0) {
        progress = Math.round((completedMilestones / rowMilestones.length) * 100);
      } else if (row.status === 'completed') {
        progress = 100;
      }

      const isDelayed =
        (row.status === 'planned' || row.status === 'active' || row.status === 'on_hold') &&
        row.deadline !== null &&
        row.deadline < today;

      return {
        ...row,
        isDelayed,
        progress,
        totalTasks: projectTasks.length,
        completedTasks,
        linkedGoals: linkedGoals
          .filter((link) => link.projectId === row.id)
          .map((link) => ({ id: link.goalId, title: link.goalTitle })),
        milestones: rowMilestones,
      };
    });
  }

  private getProjectDetailOrThrow(id: string): ProjectDetail {
    const row = this.projectsRepository.findProjectById(id);
    if (!row) {
      throw new AppError('NOT_FOUND', 'Project not found.');
    }
    const [detail] = this.hydrateProjects([row]);
    if (!detail) {
      throw new AppError('NOT_FOUND', 'Project not found.');
    }
    return detail;
  }

  listProjects(filter: IpcRequest<typeof IPC_CHANNELS.PROJECTS_LIST> = {}): {
    projects: ProjectDetail[];
  } {
    const rows = this.projectsRepository.listProjects(filter);
    return { projects: this.hydrateProjects(rows) };
  }

  createProject(input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_CREATE>): ProjectDetail {
    const goalIds = this.validateGoalIds(input.goalIds ?? []);
    const now = new Date().toISOString();
    const created = this.projectsRepository.createProject(
      {
        id: randomUUID(),
        title: input.title.trim(),
        description: input.description?.trim() ?? '',
        status: input.status ?? 'active',
        deadline: input.deadline ?? null,
        createdAt: now,
        updatedAt: now,
      },
      goalIds,
    );
    return this.getProjectDetailOrThrow(created.id);
  }

  updateProject(input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_UPDATE>): ProjectDetail {
    const existing = this.projectsRepository.findProjectById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Project not found.');
    }
    const goalIds = input.goalIds !== undefined ? this.validateGoalIds(input.goalIds) : undefined;

    this.projectsRepository.updateProject(
      input.id,
      {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.description !== undefined ? { description: input.description.trim() } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.deadline !== undefined ? { deadline: input.deadline } : {}),
        updatedAt: new Date().toISOString(),
      },
      goalIds,
    );

    return this.getProjectDetailOrThrow(input.id);
  }

  createMilestone(input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_CREATE_MILESTONE>): ProjectDetail {
    if (!this.projectsRepository.findProjectById(input.projectId)) {
      throw new AppError('NOT_FOUND', 'Project not found.');
    }
    const now = new Date().toISOString();
    this.projectsRepository.createMilestone({
      id: randomUUID(),
      projectId: input.projectId,
      title: input.title.trim(),
      dueDate: input.dueDate ?? null,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    });
    return this.getProjectDetailOrThrow(input.projectId);
  }

  updateMilestone(input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_UPDATE_MILESTONE>): ProjectDetail {
    const existing = this.projectsRepository.findMilestoneById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Project milestone not found.');
    }
    this.projectsRepository.updateMilestone(input.id, {
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      updatedAt: new Date().toISOString(),
    });
    return this.getProjectDetailOrThrow(existing.projectId);
  }

  deleteMilestone(id: string): ProjectDetail {
    const existing = this.projectsRepository.findMilestoneById(id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Project milestone not found.');
    }
    this.projectsRepository.deleteMilestone(id);
    return this.getProjectDetailOrThrow(existing.projectId);
  }
}
