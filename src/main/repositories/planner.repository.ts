import { and, asc, eq, gte, lt } from 'drizzle-orm';
import type { AvailabilityRule, CalendarEvent, TimeBlockStatus } from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { mapDbError } from '../db/errors';
import { availabilityRules, calendarEvents, dailyPlans, timeBlocks } from '../schema/index';
import { withTransaction } from './base';

export interface TimeBlockRow {
  readonly id: string;
  readonly taskId: string | null;
  readonly planId: string | null;
  readonly title: string;
  readonly startAt: string;
  readonly endAt: string;
  readonly isFixed: boolean;
  readonly status: TimeBlockStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface DailyPlanRow {
  readonly id: string;
  readonly planDate: string;
  readonly status: 'draft' | 'approved';
  readonly createdAt: string;
  readonly updatedAt: string;
}

export class PlannerRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  listAvailabilityRules(): AvailabilityRule[] {
    try {
      return this.handle.db
        .select()
        .from(availabilityRules)
        .orderBy(asc(availabilityRules.weekday), asc(availabilityRules.startTime))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findAvailabilityByWeekday(weekday: number): AvailabilityRule | undefined {
    try {
      return this.handle.db
        .select()
        .from(availabilityRules)
        .where(eq(availabilityRules.weekday, weekday))
        .get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  upsertAvailabilityRule(rule: AvailabilityRule): AvailabilityRule {
    try {
      return withTransaction(this.handle, () => {
        const existing = this.handle.db
          .select()
          .from(availabilityRules)
          .where(eq(availabilityRules.weekday, rule.weekday))
          .get();
        if (existing) {
          this.handle.db
            .update(availabilityRules)
            .set({
              startTime: rule.startTime,
              endTime: rule.endTime,
              available: rule.available,
              updatedAt: rule.updatedAt,
            })
            .where(eq(availabilityRules.id, existing.id))
            .run();
          const updated = this.handle.db
            .select()
            .from(availabilityRules)
            .where(eq(availabilityRules.id, existing.id))
            .get();
          return updated ?? rule;
        }
        this.handle.db.insert(availabilityRules).values(rule).run();
        return rule;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  insertDefaultAvailabilityRules(rules: readonly AvailabilityRule[]): void {
    try {
      withTransaction(this.handle, () => {
        if (rules.length > 0) {
          this.handle.db
            .insert(availabilityRules)
            .values([...rules])
            .run();
        }
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listCalendarEventsInRange(startBound: string, endExclusiveBound: string): CalendarEvent[] {
    try {
      return this.handle.db
        .select()
        .from(calendarEvents)
        .where(
          and(gte(calendarEvents.endAt, startBound), lt(calendarEvents.startAt, endExclusiveBound)),
        )
        .orderBy(asc(calendarEvents.startAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createCalendarEvent(record: CalendarEvent): CalendarEvent {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(calendarEvents).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteCalendarEvent(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const res = this.handle.db.delete(calendarEvents).where(eq(calendarEvents.id, id)).run();
        return res.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  ensureDailyPlan(planDate: string, idFactory: () => string, now: string): DailyPlanRow {
    try {
      return withTransaction(this.handle, () => {
        const existing = this.handle.db
          .select()
          .from(dailyPlans)
          .where(eq(dailyPlans.planDate, planDate))
          .get();
        if (existing) {
          return existing;
        }
        const created: DailyPlanRow = {
          id: idFactory(),
          planDate,
          status: 'approved',
          createdAt: now,
          updatedAt: now,
        };
        this.handle.db.insert(dailyPlans).values(created).run();
        return created;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listTimeBlocksInRange(startBound: string, endExclusiveBound: string): TimeBlockRow[] {
    try {
      return this.handle.db
        .select()
        .from(timeBlocks)
        .where(and(gte(timeBlocks.endAt, startBound), lt(timeBlocks.startAt, endExclusiveBound)))
        .orderBy(asc(timeBlocks.startAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findTimeBlockById(id: string): TimeBlockRow | undefined {
    try {
      return this.handle.db.select().from(timeBlocks).where(eq(timeBlocks.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createTimeBlock(record: TimeBlockRow): TimeBlockRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(timeBlocks).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createTimeBlocksBatch(records: readonly TimeBlockRow[]): void {
    if (records.length === 0) {
      return;
    }
    try {
      withTransaction(this.handle, () => {
        this.handle.db
          .insert(timeBlocks)
          .values([...records])
          .run();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateTimeBlock(
    id: string,
    patch: Partial<Omit<TimeBlockRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
  ): TimeBlockRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(timeBlocks).set(patch).where(eq(timeBlocks.id, id)).run();
        return this.handle.db.select().from(timeBlocks).where(eq(timeBlocks.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteTimeBlock(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const res = this.handle.db.delete(timeBlocks).where(eq(timeBlocks.id, id)).run();
        return res.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }
}
