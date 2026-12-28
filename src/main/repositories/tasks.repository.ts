import { randomUUID } from 'node:crypto';
import { and, asc, desc, eq, inArray, like, or, type SQL } from 'drizzle-orm';
import type { TaskHistoryEntry, TaskPriority, TaskStatus, TaskTag } from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { mapDbError } from '../db/errors';
import { taskDependencies, taskHistory, taskTagLinks, taskTags, tasks } from '../schema/index';
import { withTransaction } from './base';

export interface TaskRow {
  readonly id: string;
  readonly projectId: string | null;
  readonly lifeAreaId: string | null;
  readonly title: string;
  readonly description: string;
  readonly priority: TaskPriority;
  readonly status: TaskStatus;
  readonly dueDate: string | null;
  readonly originalDueDate: string | null;
  readonly estimatedMinutes: number | null;
  readonly actualMinutes: number;
  readonly completedAt: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ListTasksQuery {
  readonly status?: TaskStatus;
  readonly priority?: TaskPriority;
  readonly lifeAreaId?: string;
  readonly projectId?: string;
  readonly search?: string;
}

export interface TaskTagLinkRow {
  readonly taskId: string;
  readonly tagId: string;
  readonly tagName: string;
}

export interface TaskDependencyRow {
  readonly taskId: string;
  readonly dependsOnTaskId: string;
  readonly dependsOnTitle: string;
  readonly dependsOnStatus: TaskStatus;
}

export class TasksRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  listTasks(filter: ListTasksQuery = {}): TaskRow[] {
    try {
      const conditions: SQL[] = [];
      if (filter.status) {
        conditions.push(eq(tasks.status, filter.status));
      }
      if (filter.priority) {
        conditions.push(eq(tasks.priority, filter.priority));
      }
      if (filter.lifeAreaId) {
        conditions.push(eq(tasks.lifeAreaId, filter.lifeAreaId));
      }
      if (filter.projectId) {
        conditions.push(eq(tasks.projectId, filter.projectId));
      }
      if (filter.search) {
        const pattern = `%${filter.search}%`;
        const searchCondition = or(like(tasks.title, pattern), like(tasks.description, pattern));
        if (searchCondition) {
          conditions.push(searchCondition);
        }
      }

      const query = this.handle.db
        .select()
        .from(tasks)
        .orderBy(desc(tasks.updatedAt), asc(tasks.title));
      return conditions.length > 0 ? query.where(and(...conditions)).all() : query.all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findTaskById(id: string): TaskRow | undefined {
    try {
      return this.handle.db.select().from(tasks).where(eq(tasks.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  private replaceTaskTagsInTx(taskId: string, tagNames: readonly string[]): void {
    this.handle.db.delete(taskTagLinks).where(eq(taskTagLinks.taskId, taskId)).run();
    const normalized = [...new Set(tagNames.map((name) => name.trim()).filter(Boolean))];
    for (const name of normalized) {
      let existing = this.handle.db.select().from(taskTags).where(eq(taskTags.name, name)).get();
      if (!existing) {
        const created = { id: randomUUID(), name };
        this.handle.db.insert(taskTags).values(created).run();
        existing = created;
      }
      this.handle.db.insert(taskTagLinks).values({ taskId, tagId: existing.id }).run();
    }
  }

  createTask(
    record: TaskRow,
    tagNames: readonly string[],
    historyEntry: TaskHistoryEntry,
  ): TaskRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(tasks).values(record).run();
        if (tagNames.length > 0) {
          this.replaceTaskTagsInTx(record.id, tagNames);
        }
        this.handle.db.insert(taskHistory).values(historyEntry).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateTask(
    id: string,
    patch: Partial<Omit<TaskRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
    options?: {
      readonly tagNames?: readonly string[];
      readonly historyEntry?: TaskHistoryEntry;
    },
  ): TaskRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(tasks).set(patch).where(eq(tasks.id, id)).run();
        if (options?.tagNames !== undefined) {
          this.replaceTaskTagsInTx(id, options.tagNames);
        }
        if (options?.historyEntry) {
          this.handle.db.insert(taskHistory).values(options.historyEntry).run();
        }
        return this.handle.db.select().from(tasks).where(eq(tasks.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteTask(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const res = this.handle.db.delete(tasks).where(eq(tasks.id, id)).run();
        return res.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listAllTags(): TaskTag[] {
    try {
      return this.handle.db.select().from(taskTags).orderBy(asc(taskTags.name)).all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listTagLinksByTaskIds(taskIds: readonly string[]): TaskTagLinkRow[] {
    if (taskIds.length === 0) {
      return [];
    }
    try {
      return this.handle.db
        .select({
          taskId: taskTagLinks.taskId,
          tagId: taskTags.id,
          tagName: taskTags.name,
        })
        .from(taskTagLinks)
        .innerJoin(taskTags, eq(taskTagLinks.tagId, taskTags.id))
        .where(inArray(taskTagLinks.taskId, [...taskIds]))
        .orderBy(asc(taskTags.name))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listAllDependencyEdges(): Array<{ readonly taskId: string; readonly dependsOnTaskId: string }> {
    try {
      return this.handle.db.select().from(taskDependencies).all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listDependenciesByTaskIds(taskIds: readonly string[]): TaskDependencyRow[] {
    if (taskIds.length === 0) {
      return [];
    }
    try {
      return this.handle.db
        .select({
          taskId: taskDependencies.taskId,
          dependsOnTaskId: tasks.id,
          dependsOnTitle: tasks.title,
          dependsOnStatus: tasks.status,
        })
        .from(taskDependencies)
        .innerJoin(tasks, eq(taskDependencies.dependsOnTaskId, tasks.id))
        .where(inArray(taskDependencies.taskId, [...taskIds]))
        .orderBy(asc(tasks.title))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  addDependency(taskId: string, dependsOnTaskId: string): void {
    try {
      withTransaction(this.handle, () => {
        this.handle.db
          .insert(taskDependencies)
          .values({ taskId, dependsOnTaskId })
          .onConflictDoNothing()
          .run();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  removeDependency(taskId: string, dependsOnTaskId: string): void {
    try {
      withTransaction(this.handle, () => {
        this.handle.db
          .delete(taskDependencies)
          .where(
            and(
              eq(taskDependencies.taskId, taskId),
              eq(taskDependencies.dependsOnTaskId, dependsOnTaskId),
            ),
          )
          .run();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listHistoryByTaskIds(taskIds: readonly string[]): TaskHistoryEntry[] {
    if (taskIds.length === 0) {
      return [];
    }
    try {
      return this.handle.db
        .select()
        .from(taskHistory)
        .where(inArray(taskHistory.taskId, [...taskIds]))
        .orderBy(desc(taskHistory.createdAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }
}
