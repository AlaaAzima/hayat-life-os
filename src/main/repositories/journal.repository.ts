import { desc, eq } from 'drizzle-orm';
import type { JournalMood, ReflectionReviewType } from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { mapDbError } from '../db/errors';
import {
  gratitudeEntries,
  journalEntries,
  personalNotes,
  reflectionReviews,
} from '../schema/index';
import { withTransaction } from './base';

export interface JournalEntryRow {
  readonly id: string;
  readonly entryDate: string;
  readonly title: string;
  readonly content: string;
  readonly mood: JournalMood | null;
  readonly energyLevel: number | null;
  readonly dailyReflection: string;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface GratitudeEntryRow {
  readonly id: string;
  readonly entryDate: string;
  readonly content: string;
  readonly createdAt: string;
}

export interface ReflectionReviewRow {
  readonly id: string;
  readonly reviewType: ReflectionReviewType;
  readonly startDate: string;
  readonly endDate: string;
  readonly summary: string;
  readonly wins: string;
  readonly challenges: string;
  readonly nextFocus: string;
  readonly isAiGenerated: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface PersonalNoteRow {
  readonly id: string;
  readonly title: string;
  readonly content: string;
  readonly lifeAreaId: string | null;
  readonly pinned: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export class JournalRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  listEntries(): JournalEntryRow[] {
    try {
      return this.handle.db
        .select()
        .from(journalEntries)
        .orderBy(desc(journalEntries.entryDate), desc(journalEntries.createdAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findEntryById(id: string): JournalEntryRow | undefined {
    try {
      return this.handle.db.select().from(journalEntries).where(eq(journalEntries.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createEntry(record: JournalEntryRow): JournalEntryRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(journalEntries).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateEntry(
    id: string,
    patch: Partial<Omit<JournalEntryRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
  ): JournalEntryRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(journalEntries).set(patch).where(eq(journalEntries.id, id)).run();
        return this.handle.db.select().from(journalEntries).where(eq(journalEntries.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteEntry(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const result = this.handle.db.delete(journalEntries).where(eq(journalEntries.id, id)).run();
        return result.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listGratitudeEntries(): GratitudeEntryRow[] {
    try {
      return this.handle.db
        .select()
        .from(gratitudeEntries)
        .orderBy(desc(gratitudeEntries.entryDate), desc(gratitudeEntries.createdAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createGratitudeEntry(record: GratitudeEntryRow): GratitudeEntryRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(gratitudeEntries).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteGratitudeEntry(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const result = this.handle.db
          .delete(gratitudeEntries)
          .where(eq(gratitudeEntries.id, id))
          .run();
        return result.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listReviews(): ReflectionReviewRow[] {
    try {
      return this.handle.db
        .select()
        .from(reflectionReviews)
        .orderBy(desc(reflectionReviews.endDate), desc(reflectionReviews.createdAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findReviewById(id: string): ReflectionReviewRow | undefined {
    try {
      return this.handle.db
        .select()
        .from(reflectionReviews)
        .where(eq(reflectionReviews.id, id))
        .get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createReview(record: ReflectionReviewRow): ReflectionReviewRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(reflectionReviews).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateReview(
    id: string,
    patch: Partial<Omit<ReflectionReviewRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
  ): ReflectionReviewRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db
          .update(reflectionReviews)
          .set(patch)
          .where(eq(reflectionReviews.id, id))
          .run();
        return this.handle.db
          .select()
          .from(reflectionReviews)
          .where(eq(reflectionReviews.id, id))
          .get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteReview(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const result = this.handle.db
          .delete(reflectionReviews)
          .where(eq(reflectionReviews.id, id))
          .run();
        return result.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listNotes(): PersonalNoteRow[] {
    try {
      return this.handle.db
        .select()
        .from(personalNotes)
        .orderBy(desc(personalNotes.pinned), desc(personalNotes.updatedAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findNoteById(id: string): PersonalNoteRow | undefined {
    try {
      return this.handle.db.select().from(personalNotes).where(eq(personalNotes.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createNote(record: PersonalNoteRow): PersonalNoteRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(personalNotes).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateNote(
    id: string,
    patch: Partial<Omit<PersonalNoteRow, 'id' | 'createdAt'>> & { readonly updatedAt: string },
  ): PersonalNoteRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(personalNotes).set(patch).where(eq(personalNotes.id, id)).run();
        return this.handle.db.select().from(personalNotes).where(eq(personalNotes.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  deleteNote(id: string): boolean {
    try {
      return withTransaction(this.handle, () => {
        const result = this.handle.db.delete(personalNotes).where(eq(personalNotes.id, id)).run();
        return result.changes > 0;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }
}
