import { index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';

export const appCategories = sqliteTable(
  'app_categories',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    classification: text('classification', {
      enum: ['productive', 'neutral', 'distracting'],
    })
      .notNull()
      .default('neutral'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [uniqueIndex('app_categories_name_uidx').on(table.name)],
);

export const screenTimeLogs = sqliteTable(
  'screen_time_logs',
  {
    id: text('id').primaryKey(),
    applicationName: text('application_name').notNull(),
    categoryId: text('category_id').references(() => appCategories.id, { onDelete: 'set null' }),
    durationMinutes: integer('duration_minutes').notNull(),
    source: text('source', { enum: ['manual', 'imported', 'integration'] })
      .notNull()
      .default('manual'),
    measurementKind: text('measurement_kind', { enum: ['recorded', 'estimated'] })
      .notNull()
      .default('recorded'),
    logDate: text('log_date').notNull(), // YYYY-MM-DD
    recordedAt: text('recorded_at').notNull(),
    notes: text('notes').notNull().default(''),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('screen_time_logs_date_idx').on(table.logDate),
    index('screen_time_logs_category_idx').on(table.categoryId),
    index('screen_time_logs_source_idx').on(table.source),
  ],
);

export const distractionLogs = sqliteTable(
  'distraction_logs',
  {
    id: text('id').primaryKey(),
    trigger: text('trigger').notNull(),
    description: text('description').notNull().default(''),
    applicationName: text('application_name').notNull().default(''),
    durationMinutes: integer('duration_minutes').notNull().default(0),
    logDate: text('log_date').notNull(),
    occurredAt: text('occurred_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('distraction_logs_date_idx').on(table.logDate)],
);

export const phoneFreeSessions = sqliteTable(
  'phone_free_sessions',
  {
    id: text('id').primaryKey(),
    startedAt: text('started_at').notNull(),
    endedAt: text('ended_at'),
    plannedMinutes: integer('planned_minutes').notNull().default(60),
    actualMinutes: integer('actual_minutes').notNull().default(0),
    status: text('status', { enum: ['active', 'completed', 'cancelled'] })
      .notNull()
      .default('active'),
    notes: text('notes').notNull().default(''),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('phone_free_sessions_status_idx').on(table.status)],
);

export const usageLimits = sqliteTable(
  'usage_limits',
  {
    id: text('id').primaryKey(),
    categoryId: text('category_id').references(() => appCategories.id, { onDelete: 'cascade' }),
    dailyLimitMinutes: integer('daily_limit_minutes').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [uniqueIndex('usage_limits_category_uidx').on(table.categoryId)],
);

export const reductionPlans = sqliteTable(
  'reduction_plans',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    categoryId: text('category_id').references(() => appCategories.id, { onDelete: 'set null' }),
    baselineMinutes: integer('baseline_minutes').notNull(),
    targetMinutes: integer('target_minutes').notNull(),
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    status: text('status', { enum: ['active', 'completed', 'archived'] })
      .notNull()
      .default('active'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('reduction_plans_status_idx').on(table.status)],
);
