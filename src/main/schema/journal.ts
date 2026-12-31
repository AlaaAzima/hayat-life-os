import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { lifeAreas } from './life';

export const journalEntries = sqliteTable(
  'journal_entries',
  {
    id: text('id').primaryKey(),
    entryDate: text('entry_date').notNull(), // YYYY-MM-DD
    title: text('title').notNull().default(''),
    content: text('content').notNull(),
    mood: text('mood', {
      enum: ['energized', 'calm', 'neutral', 'stressed', 'tired'],
    }),
    energyLevel: integer('energy_level'), // 1..5
    dailyReflection: text('daily_reflection').notNull().default(''),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('journal_entries_date_idx').on(table.entryDate)],
);

export const gratitudeEntries = sqliteTable(
  'gratitude_entries',
  {
    id: text('id').primaryKey(),
    entryDate: text('entry_date').notNull(),
    content: text('content').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('gratitude_entries_date_idx').on(table.entryDate)],
);

export const reflectionReviews = sqliteTable(
  'reflection_reviews',
  {
    id: text('id').primaryKey(),
    reviewType: text('review_type', {
      enum: ['weekly', 'monthly', 'quarterly', 'annual'],
    }).notNull(),
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    summary: text('summary').notNull(),
    wins: text('wins').notNull().default(''),
    challenges: text('challenges').notNull().default(''),
    nextFocus: text('next_focus').notNull().default(''),
    isAiGenerated: integer('is_ai_generated', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('reflection_reviews_type_idx').on(table.reviewType)],
);

export const personalNotes = sqliteTable(
  'personal_notes',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    content: text('content').notNull(),
    lifeAreaId: text('life_area_id').references(() => lifeAreas.id, { onDelete: 'set null' }),
    pinned: integer('pinned', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('personal_notes_pinned_idx').on(table.pinned),
    index('personal_notes_life_area_idx').on(table.lifeAreaId),
  ],
);
