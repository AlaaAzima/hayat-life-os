import { asc, desc, eq } from 'drizzle-orm';
import type { LifeArea, LifeAreaStatus, LifeVision } from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { mapDbError } from '../db/errors';
import { lifeAreas, lifeVisions } from '../schema/index';
import { withTransaction } from './base';

export interface CreateLifeAreaRecord {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly icon: string | null;
  readonly importanceWeight: number;
  readonly status: LifeAreaStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface UpdateLifeAreaRecord {
  readonly name?: string;
  readonly description?: string;
  readonly icon?: string | null;
  readonly importanceWeight?: number;
  readonly status?: LifeAreaStatus;
  readonly updatedAt: string;
}

export class LifeRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  listAreas(includeArchived = false): LifeArea[] {
    try {
      const query = this.handle.db
        .select()
        .from(lifeAreas)
        .orderBy(desc(lifeAreas.importanceWeight), asc(lifeAreas.name));
      const rows = includeArchived
        ? query.all()
        : query.where(eq(lifeAreas.status, 'active')).all();
      return rows;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findAreaById(id: string): LifeArea | undefined {
    try {
      return this.handle.db.select().from(lifeAreas).where(eq(lifeAreas.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createArea(record: CreateLifeAreaRecord): LifeArea {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(lifeAreas).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateArea(id: string, patch: UpdateLifeAreaRecord): LifeArea | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(lifeAreas).set(patch).where(eq(lifeAreas.id, id)).run();
        return this.handle.db.select().from(lifeAreas).where(eq(lifeAreas.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listVisions(): LifeVision[] {
    try {
      return this.handle.db.select().from(lifeVisions).orderBy(desc(lifeVisions.updatedAt)).all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findVisionById(id: string): LifeVision | undefined {
    try {
      return this.handle.db.select().from(lifeVisions).where(eq(lifeVisions.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createVision(record: LifeVision): LifeVision {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(lifeVisions).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateVision(
    id: string,
    patch: { readonly title?: string; readonly content?: string; readonly updatedAt: string },
  ): LifeVision | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(lifeVisions).set(patch).where(eq(lifeVisions.id, id)).run();
        return this.handle.db.select().from(lifeVisions).where(eq(lifeVisions.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteVision(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const result = this.handle.db.delete(lifeVisions).where(eq(lifeVisions.id, id)).run();
        return result.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }
}
