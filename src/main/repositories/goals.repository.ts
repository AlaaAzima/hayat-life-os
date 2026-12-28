import { and, asc, desc, eq, inArray, ne, type SQL } from 'drizzle-orm';
import type {
  GoalHorizon,
  GoalMilestone,
  GoalPriority,
  GoalStatus,
  MilestoneStatus,
} from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { mapDbError } from '../db/errors';
import { goalMilestones, goalProjects, goals, projects } from '../schema/index';
import { withTransaction } from './base';

export interface GoalRow {
  readonly id: string;
  readonly lifeAreaId: string;
  readonly title: string;
  readonly description: string;
  readonly horizon: GoalHorizon;
  readonly priority: GoalPriority;
  readonly targetDate: string | null;
  readonly status: GoalStatus;
  readonly progress: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface GoalProjectLinkRow {
  readonly goalId: string;
  readonly projectId: string;
  readonly projectTitle: string;
  readonly projectStatus: string;
}

export interface ListGoalsQuery {
  readonly lifeAreaId?: string;
  readonly status?: GoalStatus;
  readonly horizon?: GoalHorizon;
  readonly includeArchived?: boolean;
}

export class GoalsRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  listGoals(filter: ListGoalsQuery = {}): GoalRow[] {
    try {
      const conditions: SQL[] = [];
      if (filter.lifeAreaId) {
        conditions.push(eq(goals.lifeAreaId, filter.lifeAreaId));
      }
      if (filter.status) {
        conditions.push(eq(goals.status, filter.status));
      } else if (!filter.includeArchived) {
        conditions.push(ne(goals.status, 'archived'));
      }
      if (filter.horizon) {
        conditions.push(eq(goals.horizon, filter.horizon));
      }

      const query = this.handle.db
        .select()
        .from(goals)
        .orderBy(desc(goals.updatedAt), asc(goals.title));
      return conditions.length > 0 ? query.where(and(...conditions)).all() : query.all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findGoalById(id: string): GoalRow | undefined {
    try {
      return this.handle.db.select().from(goals).where(eq(goals.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createGoal(record: GoalRow): GoalRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(goals).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateGoal(
    id: string,
    patch: Partial<Omit<GoalRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
  ): GoalRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(goals).set(patch).where(eq(goals.id, id)).run();
        return this.handle.db.select().from(goals).where(eq(goals.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listMilestonesByGoalIds(goalIds: readonly string[]): GoalMilestone[] {
    if (goalIds.length === 0) {
      return [];
    }
    try {
      return this.handle.db
        .select()
        .from(goalMilestones)
        .where(inArray(goalMilestones.goalId, [...goalIds]))
        .orderBy(asc(goalMilestones.dueDate), asc(goalMilestones.createdAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findMilestoneById(id: string): GoalMilestone | undefined {
    try {
      return this.handle.db.select().from(goalMilestones).where(eq(goalMilestones.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createMilestone(record: GoalMilestone): GoalMilestone {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(goalMilestones).values(record).run();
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
  ): GoalMilestone | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(goalMilestones).set(patch).where(eq(goalMilestones.id, id)).run();
        return this.handle.db.select().from(goalMilestones).where(eq(goalMilestones.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteMilestone(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const res = this.handle.db.delete(goalMilestones).where(eq(goalMilestones.id, id)).run();
        return res.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listLinkedProjectsByGoalIds(goalIds: readonly string[]): GoalProjectLinkRow[] {
    if (goalIds.length === 0) {
      return [];
    }
    try {
      return this.handle.db
        .select({
          goalId: goalProjects.goalId,
          projectId: projects.id,
          projectTitle: projects.title,
          projectStatus: projects.status,
        })
        .from(goalProjects)
        .innerJoin(projects, eq(goalProjects.projectId, projects.id))
        .where(inArray(goalProjects.goalId, [...goalIds]))
        .orderBy(asc(projects.title))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }
}
