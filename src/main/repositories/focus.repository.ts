import { desc, eq, inArray } from 'drizzle-orm';
import type { FocusInterruption, FocusSessionStatus } from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { mapDbError } from '../db/errors';
import { focusInterruptions, focusSessions } from '../schema/index';
import { withTransaction } from './base';

export interface FocusSessionRow {
  readonly id: string;
  readonly taskId: string | null;
  readonly title: string;
  readonly targetMinutes: number;
  readonly startedAt: string;
  readonly lastResumedAt: string | null;
  readonly pausedAt: string | null;
  readonly endedAt: string | null;
  readonly accumulatedSeconds: number;
  readonly durationMinutes: number;
  readonly status: FocusSessionStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export class FocusRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  listSessions(limit = 50): FocusSessionRow[] {
    try {
      return this.handle.db
        .select()
        .from(focusSessions)
        .orderBy(desc(focusSessions.startedAt))
        .limit(limit)
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findCurrentOpenSession(): FocusSessionRow | undefined {
    try {
      return this.handle.db
        .select()
        .from(focusSessions)
        .where(inArray(focusSessions.status, ['active', 'paused']))
        .orderBy(desc(focusSessions.startedAt))
        .get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findSessionById(id: string): FocusSessionRow | undefined {
    try {
      return this.handle.db.select().from(focusSessions).where(eq(focusSessions.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createSession(record: FocusSessionRow): FocusSessionRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(focusSessions).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateSession(
    id: string,
    patch: Partial<Omit<FocusSessionRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
  ): FocusSessionRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(focusSessions).set(patch).where(eq(focusSessions.id, id)).run();
        return this.handle.db.select().from(focusSessions).where(eq(focusSessions.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listInterruptionsBySessionIds(sessionIds: readonly string[]): FocusInterruption[] {
    if (sessionIds.length === 0) {
      return [];
    }
    try {
      return this.handle.db
        .select()
        .from(focusInterruptions)
        .where(inArray(focusInterruptions.sessionId, [...sessionIds]))
        .orderBy(desc(focusInterruptions.occurredAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  addInterruption(record: FocusInterruption): FocusInterruption {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(focusInterruptions).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }
}
