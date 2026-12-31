import { randomUUID } from 'node:crypto';
import type { IpcRequest, TaskDetail, TaskTag } from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { AppError } from '../db/errors';
import type { LifeRepository } from '../repositories/life.repository';
import type { ProjectsRepository } from '../repositories/projects.repository';
import type { TaskRow, TasksRepository } from '../repositories/tasks.repository';
import { formatLocalIsoDate } from './date-utils';

export class TasksService {
  constructor(
    private readonly tasksRepository: TasksRepository,
    private readonly lifeRepository: LifeRepository,
    private readonly projectsRepository: ProjectsRepository,
    private readonly getToday: () => string = () => formatLocalIsoDate(),
  ) {}

  private currentTimestamp(): string {
    const today = this.getToday();
    const realNow = new Date();
    return formatLocalIsoDate(realNow) === today ? realNow.toISOString() : `${today}T12:00:00.000Z`;
  }

  private validateRelations(lifeAreaId?: string | null, projectId?: string | null): void {
    if (lifeAreaId) {
      const area = this.lifeRepository.findAreaById(lifeAreaId);
      if (!area) {
        throw new AppError('VALIDATION_ERROR', 'Selected life area does not exist.');
      }
    }
    if (projectId) {
      const project = this.projectsRepository.findProjectById(projectId);
      if (!project) {
        throw new AppError('VALIDATION_ERROR', 'Selected project does not exist.');
      }
    }
  }

  private hydrateTasks(rows: readonly TaskRow[]): TaskDetail[] {
    if (rows.length === 0) {
      return [];
    }
    const taskIds = rows.map((row) => row.id);
    const areasById = new Map(
      this.lifeRepository.listAreas(true).map((area) => [area.id, area.name]),
    );
    const projectsById = new Map(
      this.projectsRepository.listProjects({ includeArchived: true }).map((p) => [p.id, p.title]),
    );
    const tagLinks = this.tasksRepository.listTagLinksByTaskIds(taskIds);
    const dependencies = this.tasksRepository.listDependenciesByTaskIds(taskIds);
    const historyRows = this.tasksRepository.listHistoryByTaskIds(taskIds);
    const today = this.getToday();

    return rows.map((row) => {
      const isOverdue =
        row.dueDate !== null &&
        row.dueDate < today &&
        row.status !== 'completed' &&
        row.status !== 'cancelled';

      return {
        ...row,
        projectTitle: row.projectId ? (projectsById.get(row.projectId) ?? null) : null,
        lifeAreaName: row.lifeAreaId ? (areasById.get(row.lifeAreaId) ?? null) : null,
        isOverdue,
        tags: tagLinks
          .filter((link) => link.taskId === row.id)
          .map((link) => ({ id: link.tagId, name: link.tagName })),
        dependsOn: dependencies
          .filter((dep) => dep.taskId === row.id)
          .map((dep) => ({
            id: dep.dependsOnTaskId,
            title: dep.dependsOnTitle,
            status: dep.dependsOnStatus,
          })),
        history: historyRows.filter((entry) => entry.taskId === row.id),
      };
    });
  }

  private getTaskDetailOrThrow(id: string): TaskDetail {
    const row = this.tasksRepository.findTaskById(id);
    if (!row) {
      throw new AppError('NOT_FOUND', 'Task not found.');
    }
    const [detail] = this.hydrateTasks([row]);
    if (!detail) {
      throw new AppError('NOT_FOUND', 'Task not found.');
    }
    return detail;
  }

  listTasks(filter: IpcRequest<typeof IPC_CHANNELS.TASKS_LIST> = {}): {
    tasks: TaskDetail[];
    tags: TaskTag[];
  } {
    const rows = this.tasksRepository.listTasks({
      status: filter.status,
      priority: filter.priority,
      lifeAreaId: filter.lifeAreaId,
      projectId: filter.projectId,
      search: filter.search,
    });

    let hydrated = this.hydrateTasks(rows);
    if (filter.tagName) {
      const needle = filter.tagName.trim().toLowerCase();
      hydrated = hydrated.filter((task) =>
        task.tags.some((tag) => tag.name.toLowerCase() === needle),
      );
    }

    const today = this.getToday();
    switch (filter.view) {
      case 'inbox':
        hydrated = hydrated.filter((task) => task.status === 'inbox');
        break;
      case 'upcoming':
        hydrated = hydrated.filter(
          (task) =>
            task.dueDate !== null &&
            task.dueDate >= today &&
            task.status !== 'completed' &&
            task.status !== 'cancelled',
        );
        break;
      case 'overdue':
        hydrated = hydrated.filter((task) => task.isOverdue);
        break;
      case 'completed':
        hydrated = hydrated.filter((task) => task.status === 'completed');
        break;
      default:
        break;
    }

    return {
      tasks: hydrated,
      tags: this.tasksRepository.listAllTags(),
    };
  }

  createTask(input: IpcRequest<typeof IPC_CHANNELS.TASKS_CREATE>): TaskDetail {
    this.validateRelations(input.lifeAreaId, input.projectId);
    const now = this.currentTimestamp();
    const id = randomUUID();
    const status = input.status ?? 'inbox';
    const record: TaskRow = {
      id,
      projectId: input.projectId ?? null,
      lifeAreaId: input.lifeAreaId ?? null,
      title: input.title.trim(),
      description: input.description?.trim() ?? '',
      priority: input.priority ?? 'medium',
      status,
      dueDate: input.dueDate ?? null,
      originalDueDate: input.dueDate ?? null,
      estimatedMinutes: input.estimatedMinutes ?? null,
      actualMinutes: 0,
      completedAt: status === 'completed' ? now : null,
      createdAt: now,
      updatedAt: now,
    };

    this.tasksRepository.createTask(record, input.tagNames ?? [], {
      id: randomUUID(),
      taskId: id,
      oldStatus: null,
      newStatus: status,
      oldDueDate: null,
      newDueDate: record.dueDate,
      reason: null,
      createdAt: now,
    });

    return this.getTaskDetailOrThrow(id);
  }

  updateTask(input: IpcRequest<typeof IPC_CHANNELS.TASKS_UPDATE>): TaskDetail {
    const existing = this.tasksRepository.findTaskById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Task not found.');
    }
    this.validateRelations(input.lifeAreaId, input.projectId);

    const nextStatus = input.status ?? existing.status;
    if (nextStatus === 'completed' && existing.status !== 'completed') {
      const deps = this.tasksRepository.listDependenciesByTaskIds([input.id]);
      const blockers = deps.filter(
        (dep) => dep.dependsOnStatus !== 'completed' && dep.dependsOnStatus !== 'cancelled',
      );
      if (blockers.length > 0) {
        throw new AppError(
          'VALIDATION_ERROR',
          'Complete prerequisite dependency tasks before completing this task.',
        );
      }
    }

    const now = this.currentTimestamp();
    const nextDueDate = input.dueDate !== undefined ? input.dueDate : existing.dueDate;
    const statusChanged = nextStatus !== existing.status;
    const dueDateChanged = nextDueDate !== existing.dueDate;

    let completedAt = existing.completedAt;
    if (nextStatus === 'completed' && existing.status !== 'completed') {
      completedAt = now;
    } else if (nextStatus !== 'completed' && existing.status === 'completed') {
      completedAt = null;
    }

    const originalDueDate = existing.originalDueDate ?? nextDueDate;

    this.tasksRepository.updateTask(
      input.id,
      {
        ...(input.title !== undefined ? { title: input.title.trim() } : {}),
        ...(input.description !== undefined ? { description: input.description.trim() } : {}),
        ...(input.priority !== undefined ? { priority: input.priority } : {}),
        ...(input.status !== undefined ? { status: input.status } : {}),
        ...(input.lifeAreaId !== undefined ? { lifeAreaId: input.lifeAreaId } : {}),
        ...(input.projectId !== undefined ? { projectId: input.projectId } : {}),
        ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
        ...(input.estimatedMinutes !== undefined
          ? { estimatedMinutes: input.estimatedMinutes }
          : {}),
        ...(input.actualMinutes !== undefined ? { actualMinutes: input.actualMinutes } : {}),
        originalDueDate,
        completedAt,
        updatedAt: now,
      },
      {
        tagNames: input.tagNames,
        historyEntry:
          statusChanged || dueDateChanged
            ? {
                id: randomUUID(),
                taskId: input.id,
                oldStatus: existing.status,
                newStatus: nextStatus,
                oldDueDate: existing.dueDate,
                newDueDate: nextDueDate,
                reason: input.reason?.trim() ?? null,
                createdAt: now,
              }
            : undefined,
      },
    );

    return this.getTaskDetailOrThrow(input.id);
  }

  postponeTask(input: IpcRequest<typeof IPC_CHANNELS.TASKS_POSTPONE>): TaskDetail {
    const existing = this.tasksRepository.findTaskById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Task not found.');
    }
    if (existing.status === 'completed' || existing.status === 'cancelled') {
      throw new AppError('VALIDATION_ERROR', 'Completed or cancelled tasks cannot be postponed.');
    }

    const now = new Date().toISOString();
    const preservedOriginalDueDate = existing.originalDueDate ?? existing.dueDate;

    this.tasksRepository.updateTask(
      input.id,
      {
        status: 'postponed',
        dueDate: input.newDueDate,
        originalDueDate: preservedOriginalDueDate,
        updatedAt: now,
      },
      {
        historyEntry: {
          id: randomUUID(),
          taskId: input.id,
          oldStatus: existing.status,
          newStatus: 'postponed',
          oldDueDate: existing.dueDate,
          newDueDate: input.newDueDate,
          reason: input.reason.trim(),
          createdAt: now,
        },
      },
    );

    return this.getTaskDetailOrThrow(input.id);
  }

  addDependency(input: IpcRequest<typeof IPC_CHANNELS.TASKS_ADD_DEPENDENCY>): TaskDetail {
    if (input.taskId === input.dependsOnTaskId) {
      throw new AppError('VALIDATION_ERROR', 'A task cannot depend on itself.');
    }
    if (
      !this.tasksRepository.findTaskById(input.taskId) ||
      !this.tasksRepository.findTaskById(input.dependsOnTaskId)
    ) {
      throw new AppError('NOT_FOUND', 'Task or dependency target not found.');
    }

    // Prevent circular dependencies: check if dependsOnTaskId already reaches taskId.
    const edges = this.tasksRepository.listAllDependencyEdges();
    const adjacency = new Map<string, string[]>();
    for (const edge of edges) {
      const list = adjacency.get(edge.taskId) ?? [];
      list.push(edge.dependsOnTaskId);
      adjacency.set(edge.taskId, list);
    }

    const visited = new Set<string>();
    const queue: string[] = [input.dependsOnTaskId];
    while (queue.length > 0) {
      const current = queue.shift();
      if (!current || visited.has(current)) {
        continue;
      }
      if (current === input.taskId) {
        throw new AppError('VALIDATION_ERROR', 'Circular task dependencies are not allowed.');
      }
      visited.add(current);
      for (const next of adjacency.get(current) ?? []) {
        if (!visited.has(next)) {
          queue.push(next);
        }
      }
    }

    this.tasksRepository.addDependency(input.taskId, input.dependsOnTaskId);
    return this.getTaskDetailOrThrow(input.taskId);
  }

  removeDependency(input: IpcRequest<typeof IPC_CHANNELS.TASKS_REMOVE_DEPENDENCY>): TaskDetail {
    if (!this.tasksRepository.findTaskById(input.taskId)) {
      throw new AppError('NOT_FOUND', 'Task not found.');
    }
    this.tasksRepository.removeDependency(input.taskId, input.dependsOnTaskId);
    return this.getTaskDetailOrThrow(input.taskId);
  }

  deleteTask(id: string): { deleted: true } {
    const deleted = this.tasksRepository.deleteTask(id);
    if (!deleted) {
      throw new AppError('NOT_FOUND', 'Task not found.');
    }
    return { deleted: true };
  }
}
