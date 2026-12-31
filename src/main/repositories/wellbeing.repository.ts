import { desc, eq, isNull } from 'drizzle-orm';
import type {
  AppClassification,
  PhoneFreeSessionStatus,
  ReductionPlanStatus,
  ScreenTimeMeasurementKind,
  ScreenTimeSource,
} from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { mapDbError } from '../db/errors';
import {
  appCategories,
  distractionLogs,
  phoneFreeSessions,
  reductionPlans,
  screenTimeLogs,
  usageLimits,
} from '../schema/index';
import { withTransaction } from './base';

export interface AppCategoryRow {
  readonly id: string;
  readonly name: string;
  readonly classification: AppClassification;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ScreenTimeLogRow {
  readonly id: string;
  readonly applicationName: string;
  readonly categoryId: string | null;
  readonly durationMinutes: number;
  readonly source: ScreenTimeSource;
  readonly measurementKind: ScreenTimeMeasurementKind;
  readonly logDate: string;
  readonly recordedAt: string;
  readonly notes: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface DistractionLogRow {
  readonly id: string;
  readonly trigger: string;
  readonly description: string;
  readonly applicationName: string;
  readonly durationMinutes: number;
  readonly logDate: string;
  readonly occurredAt: string;
  readonly createdAt: string;
}

export interface PhoneFreeSessionRow {
  readonly id: string;
  readonly startedAt: string;
  readonly endedAt: string | null;
  readonly plannedMinutes: number;
  readonly actualMinutes: number;
  readonly status: PhoneFreeSessionStatus;
  readonly notes: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface UsageLimitRow {
  readonly id: string;
  readonly categoryId: string | null;
  readonly dailyLimitMinutes: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface ReductionPlanRow {
  readonly id: string;
  readonly title: string;
  readonly categoryId: string | null;
  readonly baselineMinutes: number;
  readonly targetMinutes: number;
  readonly startDate: string;
  readonly endDate: string;
  readonly status: ReductionPlanStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export class WellbeingRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  listCategories(): AppCategoryRow[] {
    try {
      return this.handle.db.select().from(appCategories).orderBy(appCategories.name).all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findCategoryById(id: string): AppCategoryRow | undefined {
    try {
      return this.handle.db.select().from(appCategories).where(eq(appCategories.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findCategoryByName(name: string): AppCategoryRow | undefined {
    try {
      return this.handle.db.select().from(appCategories).where(eq(appCategories.name, name)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createCategory(record: AppCategoryRow): AppCategoryRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(appCategories).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateCategory(
    id: string,
    patch: Partial<Omit<AppCategoryRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
  ): AppCategoryRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(appCategories).set(patch).where(eq(appCategories.id, id)).run();
        return this.handle.db.select().from(appCategories).where(eq(appCategories.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listScreenTimeLogs(): ScreenTimeLogRow[] {
    try {
      return this.handle.db
        .select()
        .from(screenTimeLogs)
        .orderBy(desc(screenTimeLogs.logDate), desc(screenTimeLogs.recordedAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findScreenTimeLogById(id: string): ScreenTimeLogRow | undefined {
    try {
      return this.handle.db.select().from(screenTimeLogs).where(eq(screenTimeLogs.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createScreenTimeLog(record: ScreenTimeLogRow): ScreenTimeLogRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(screenTimeLogs).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createScreenTimeLogsBatch(records: readonly ScreenTimeLogRow[]): ScreenTimeLogRow[] {
    try {
      withTransaction(this.handle, () => {
        for (const record of records) {
          this.handle.db.insert(screenTimeLogs).values(record).run();
        }
      });
      return [...records];
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteScreenTimeLog(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const result = this.handle.db.delete(screenTimeLogs).where(eq(screenTimeLogs.id, id)).run();
        return result.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listDistractions(): DistractionLogRow[] {
    try {
      return this.handle.db
        .select()
        .from(distractionLogs)
        .orderBy(desc(distractionLogs.logDate), desc(distractionLogs.occurredAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findDistractionById(id: string): DistractionLogRow | undefined {
    try {
      return this.handle.db.select().from(distractionLogs).where(eq(distractionLogs.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createDistraction(record: DistractionLogRow): DistractionLogRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(distractionLogs).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteDistraction(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const result = this.handle.db
          .delete(distractionLogs)
          .where(eq(distractionLogs.id, id))
          .run();
        return result.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listPhoneFreeSessions(limit = 50): PhoneFreeSessionRow[] {
    try {
      return this.handle.db
        .select()
        .from(phoneFreeSessions)
        .orderBy(desc(phoneFreeSessions.startedAt))
        .limit(limit)
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findActivePhoneFreeSession(): PhoneFreeSessionRow | undefined {
    try {
      return this.handle.db
        .select()
        .from(phoneFreeSessions)
        .where(eq(phoneFreeSessions.status, 'active'))
        .orderBy(desc(phoneFreeSessions.startedAt))
        .get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findPhoneFreeSessionById(id: string): PhoneFreeSessionRow | undefined {
    try {
      return this.handle.db
        .select()
        .from(phoneFreeSessions)
        .where(eq(phoneFreeSessions.id, id))
        .get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createPhoneFreeSession(record: PhoneFreeSessionRow): PhoneFreeSessionRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(phoneFreeSessions).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updatePhoneFreeSession(
    id: string,
    patch: Partial<Omit<PhoneFreeSessionRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
  ): PhoneFreeSessionRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db
          .update(phoneFreeSessions)
          .set(patch)
          .where(eq(phoneFreeSessions.id, id))
          .run();
        return this.handle.db
          .select()
          .from(phoneFreeSessions)
          .where(eq(phoneFreeSessions.id, id))
          .get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listUsageLimits(): UsageLimitRow[] {
    try {
      return this.handle.db.select().from(usageLimits).orderBy(desc(usageLimits.updatedAt)).all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findUsageLimitByCategory(categoryId: string | null): UsageLimitRow | undefined {
    try {
      const condition =
        categoryId === null
          ? isNull(usageLimits.categoryId)
          : eq(usageLimits.categoryId, categoryId);
      return this.handle.db.select().from(usageLimits).where(condition).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  upsertUsageLimit(record: UsageLimitRow): UsageLimitRow {
    try {
      return withTransaction(this.handle, () => {
        const condition =
          record.categoryId === null
            ? isNull(usageLimits.categoryId)
            : eq(usageLimits.categoryId, record.categoryId);
        const existing = this.handle.db.select().from(usageLimits).where(condition).get();
        if (existing) {
          this.handle.db
            .update(usageLimits)
            .set({
              dailyLimitMinutes: record.dailyLimitMinutes,
              updatedAt: record.updatedAt,
            })
            .where(eq(usageLimits.id, existing.id))
            .run();
          return {
            ...existing,
            dailyLimitMinutes: record.dailyLimitMinutes,
            updatedAt: record.updatedAt,
          };
        }
        this.handle.db.insert(usageLimits).values(record).run();
        return record;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteUsageLimit(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const result = this.handle.db.delete(usageLimits).where(eq(usageLimits.id, id)).run();
        return result.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listReductionPlans(): ReductionPlanRow[] {
    try {
      return this.handle.db
        .select()
        .from(reductionPlans)
        .orderBy(desc(reductionPlans.createdAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findReductionPlanById(id: string): ReductionPlanRow | undefined {
    try {
      return this.handle.db.select().from(reductionPlans).where(eq(reductionPlans.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createReductionPlan(record: ReductionPlanRow): ReductionPlanRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(reductionPlans).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateReductionPlan(
    id: string,
    patch: Partial<Omit<ReductionPlanRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
  ): ReductionPlanRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(reductionPlans).set(patch).where(eq(reductionPlans.id, id)).run();
        return this.handle.db.select().from(reductionPlans).where(eq(reductionPlans.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }
}
