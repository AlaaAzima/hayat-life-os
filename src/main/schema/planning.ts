import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { tasks } from './tasks';

export const availabilityRules = sqliteTable(
  'availability_rules',
  {
    id: text('id').primaryKey(),
    weekday: integer('weekday').notNull(), // 0 (Sunday) .. 6 (Saturday)
    startTime: text('start_time').notNull(), // HH:MM
    endTime: text('end_time').notNull(), // HH:MM
    available: integer('available', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('availability_rules_weekday_idx').on(table.weekday)],
);

export const calendarEvents = sqliteTable(
  'calendar_events',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    startAt: text('start_at').notNull(), // ISO YYYY-MM-DDTHH:MM
    endAt: text('end_at').notNull(), // ISO YYYY-MM-DDTHH:MM
    isFixed: integer('is_fixed', { mode: 'boolean' }).notNull().default(true),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('calendar_events_start_idx').on(table.startAt)],
);

export const dailyPlans = sqliteTable(
  'daily_plans',
  {
    id: text('id').primaryKey(),
    planDate: text('plan_date').notNull().unique(), // YYYY-MM-DD
    status: text('status', { enum: ['draft', 'approved'] })
      .notNull()
      .default('approved'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('daily_plans_date_idx').on(table.planDate)],
);

export const timeBlocks = sqliteTable(
  'time_blocks',
  {
    id: text('id').primaryKey(),
    taskId: text('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    planId: text('plan_id').references(() => dailyPlans.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    startAt: text('start_at').notNull(), // YYYY-MM-DDTHH:MM
    endAt: text('end_at').notNull(), // YYYY-MM-DDTHH:MM
    isFixed: integer('is_fixed', { mode: 'boolean' }).notNull().default(false),
    status: text('status', { enum: ['planned', 'completed', 'missed', 'cancelled'] })
      .notNull()
      .default('planned'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('time_blocks_start_idx').on(table.startAt),
    index('time_blocks_task_idx').on(table.taskId),
    index('time_blocks_plan_idx').on(table.planId),
  ],
);
