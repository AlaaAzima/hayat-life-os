import { and, asc, desc, eq, inArray } from 'drizzle-orm';
import type {
  HabitLog,
  HabitRecurrenceRule,
  HabitStatus,
  RoutineType,
} from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { mapDbError } from '../db/errors';
import { habitLogs, habits, routineItems, routines } from '../schema/index';
import { withTransaction } from './base';

export interface HabitRow {
  readonly id: string;
  readonly lifeAreaId: string | null;
  readonly name: string;
  readonly description: string;
  readonly recurrenceRule: HabitRecurrenceRule;
  readonly recurrenceDays: string;
  readonly targetValue: number;
  readonly unit: string;
  readonly status: HabitStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface RoutineRow {
  readonly id: string;
  readonly name: string;
  readonly routineType: RoutineType;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface RoutineItemRow {
  readonly id: string;
  readonly routineId: string;
  readonly habitId: string;
  readonly position: number;
}

export class HabitsRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  listHabits(includeArchived = false): HabitRow[] {
    try {
      const query = this.handle.db.select().from(habits).orderBy(asc(habits.name));
      return includeArchived ? query.all() : query.where(eq(habits.status, 'active')).all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findHabitById(id: string): HabitRow | undefined {
    try {
      return this.handle.db.select().from(habits).where(eq(habits.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createHabit(record: HabitRow): HabitRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(habits).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateHabit(
    id: string,
    patch: Partial<Omit<HabitRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
  ): HabitRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(habits).set(patch).where(eq(habits.id, id)).run();
        return this.handle.db.select().from(habits).where(eq(habits.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listLogsByHabitIds(habitIds: readonly string[]): HabitLog[] {
    if (habitIds.length === 0) {
      return [];
    }
    try {
      return this.handle.db
        .select()
        .from(habitLogs)
        .where(inArray(habitLogs.habitId, [...habitIds]))
        .orderBy(desc(habitLogs.logDate))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  upsertLog(record: HabitLog): HabitLog {
    try {
      return withTransaction(this.handle, () => {
        const existing = this.handle.db
          .select()
          .from(habitLogs)
          .where(and(eq(habitLogs.habitId, record.habitId), eq(habitLogs.logDate, record.logDate)))
          .get();
        if (existing) {
          this.handle.db
            .update(habitLogs)
            .set({
              completed: record.completed,
              value: record.value,
              updatedAt: record.updatedAt,
            })
            .where(eq(habitLogs.id, existing.id))
            .run();
          const updated = this.handle.db
            .select()
            .from(habitLogs)
            .where(eq(habitLogs.id, existing.id))
            .get();
          return updated ?? record;
        }
        this.handle.db.insert(habitLogs).values(record).run();
        return record;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listRoutines(): RoutineRow[] {
    try {
      return this.handle.db
        .select()
        .from(routines)
        .orderBy(asc(routines.routineType), asc(routines.name))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findRoutineById(id: string): RoutineRow | undefined {
    try {
      return this.handle.db.select().from(routines).where(eq(routines.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listRoutineItems(routineIds: readonly string[]): RoutineItemRow[] {
    if (routineIds.length === 0) {
      return [];
    }
    try {
      return this.handle.db
        .select()
        .from(routineItems)
        .where(inArray(routineItems.routineId, [...routineIds]))
        .orderBy(asc(routineItems.position))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createRoutine(record: RoutineRow, items: readonly RoutineItemRow[]): RoutineRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(routines).values(record).run();
        if (items.length > 0) {
          this.handle.db
            .insert(routineItems)
            .values([...items])
            .run();
        }
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateRoutine(
    id: string,
    patch: Partial<Omit<RoutineRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
    items?: readonly RoutineItemRow[],
  ): RoutineRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(routines).set(patch).where(eq(routines.id, id)).run();
        if (items !== undefined) {
          this.handle.db.delete(routineItems).where(eq(routineItems.routineId, id)).run();
          if (items.length > 0) {
            this.handle.db
              .insert(routineItems)
              .values([...items])
              .run();
          }
        }
        return this.handle.db.select().from(routines).where(eq(routines.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteRoutine(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const res = this.handle.db.delete(routines).where(eq(routines.id, id)).run();
        return res.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }
}
