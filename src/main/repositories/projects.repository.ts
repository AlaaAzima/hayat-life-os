import { and, asc, desc, eq, inArray, ne, type SQL } from 'drizzle-orm';
import type { MilestoneStatus, ProjectMilestone, ProjectStatus } from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { mapDbError } from '../db/errors';
import { goalProjects, goals, projectMilestones, projects } from '../schema/index';
import { withTransaction } from './base';

export interface ProjectRow {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly status: ProjectStatus;
  readonly deadline: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ProjectGoalLinkRow {
  readonly projectId: string;
  readonly goalId: string;
  readonly goalTitle: string;
}

export interface ListProjectsQuery {
  readonly status?: ProjectStatus;
  readonly goalId?: string;
  readonly includeArchived?: boolean;
}

export class ProjectsRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  listProjects(filter: ListProjectsQuery = {}): ProjectRow[] {
    try {
      if (filter.goalId) {
        const linked = this.handle.db
          .select({ projectId: goalProjects.projectId })
          .from(goalProjects)
          .where(eq(goalProjects.goalId, filter.goalId))
          .all();
        const ids = linked.map((row) => row.projectId);
        if (ids.length === 0) {
          return [];
        }
        const conditions: SQL[] = [inArray(projects.id, ids)];
        if (filter.status) {
          conditions.push(eq(projects.status, filter.status));
        } else if (!filter.includeArchived) {
          conditions.push(ne(projects.status, 'archived'));
        }
        return this.handle.db
          .select()
          .from(projects)
          .where(and(...conditions))
          .orderBy(desc(projects.updatedAt), asc(projects.title))
          .all();
      }

      const conditions: SQL[] = [];
      if (filter.status) {
        conditions.push(eq(projects.status, filter.status));
      } else if (!filter.includeArchived) {
        conditions.push(ne(projects.status, 'archived'));
      }
      const query = this.handle.db
        .select()
        .from(projects)
        .orderBy(desc(projects.updatedAt), asc(projects.title));
      return conditions.length > 0 ? query.where(and(...conditions)).all() : query.all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findProjectById(id: string): ProjectRow | undefined {
    try {
      return this.handle.db.select().from(projects).where(eq(projects.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createProject(record: ProjectRow, goalIds: readonly string[]): ProjectRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(projects).values(record).run();
        if (goalIds.length > 0) {
          this.handle.db
            .insert(goalProjects)
            .values(goalIds.map((goalId) => ({ goalId, projectId: record.id })))
            .run();
        }
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateProject(
    id: string,
    patch: Partial<Omit<ProjectRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
    goalIds?: readonly string[],
  ): ProjectRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(projects).set(patch).where(eq(projects.id, id)).run();
        if (goalIds !== undefined) {
          this.handle.db.delete(goalProjects).where(eq(goalProjects.projectId, id)).run();
          if (goalIds.length > 0) {
            this.handle.db
              .insert(goalProjects)
              .values(goalIds.map((goalId) => ({ goalId, projectId: id })))
              .run();
          }
        }
        return this.handle.db.select().from(projects).where(eq(projects.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listLinkedGoalsByProjectIds(projectIds: readonly string[]): ProjectGoalLinkRow[] {
    if (projectIds.length === 0) {
      return [];
    }
    try {
      return this.handle.db
        .select({
          projectId: goalProjects.projectId,
          goalId: goals.id,
          goalTitle: goals.title,
        })
        .from(goalProjects)
        .innerJoin(goals, eq(goalProjects.goalId, goals.id))
        .where(inArray(goalProjects.projectId, [...projectIds]))
        .orderBy(asc(goals.title))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listMilestonesByProjectIds(projectIds: readonly string[]): ProjectMilestone[] {
    if (projectIds.length === 0) {
      return [];
    }
    try {
      return this.handle.db
        .select()
        .from(projectMilestones)
        .where(inArray(projectMilestones.projectId, [...projectIds]))
        .orderBy(asc(projectMilestones.dueDate), asc(projectMilestones.createdAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findMilestoneById(id: string): ProjectMilestone | undefined {
    try {
      return this.handle.db
        .select()
        .from(projectMilestones)
        .where(eq(projectMilestones.id, id))
        .get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createMilestone(record: ProjectMilestone): ProjectMilestone {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(projectMilestones).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateMilestone(
    id: string,
    patch: {
      readonly title?: string;
      readonly dueDate?: string | null;
      readonly status?: MilestoneStatus;
      readonly updatedAt: string;
    },
  ): ProjectMilestone | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db
          .update(projectMilestones)
          .set(patch)
          .where(eq(projectMilestones.id, id))
          .run();
        return this.handle.db
          .select()
          .from(projectMilestones)
          .where(eq(projectMilestones.id, id))
          .get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteMilestone(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const res = this.handle.db
          .delete(projectMilestones)
          .where(eq(projectMilestones.id, id))
          .run();
        return res.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }
}
