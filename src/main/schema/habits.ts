import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import { lifeAreas } from './life';

export const habits = sqliteTable(
  'habits',
  {
    id: text('id').primaryKey(),
    lifeAreaId: text('life_area_id').references(() => lifeAreas.id, { onDelete: 'set null' }),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    recurrenceRule: text('recurrence_rule', {
      enum: ['daily', 'weekdays', 'weekends', 'custom'],
    })
      .notNull()
      .default('daily'),
    recurrenceDays: text('recurrence_days').notNull().default('[0,1,2,3,4,5,6]'),
    targetValue: real('target_value').notNull().default(1),
    unit: text('unit').notNull().default('check'),
    status: text('status', { enum: ['active', 'archived'] })
      .notNull()
      .default('active'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('habits_status_idx').on(table.status),
    index('habits_life_area_idx').on(table.lifeAreaId),
  ],
);

export const habitLogs = sqliteTable(
  'habit_logs',
  {
    id: text('id').primaryKey(),
    habitId: text('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    logDate: text('log_date').notNull(), // YYYY-MM-DD
    completed: integer('completed', { mode: 'boolean' }).notNull().default(true),
    value: real('value').notNull().default(1),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    uniqueIndex('habit_logs_habit_date_uidx').on(table.habitId, table.logDate),
    index('habit_logs_date_idx').on(table.logDate),
  ],
);

export const routines = sqliteTable('routines', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  routineType: text('routine_type', { enum: ['morning', 'evening', 'custom'] })
    .notNull()
    .default('morning'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const routineItems = sqliteTable(
  'routine_items',
  {
    id: text('id').primaryKey(),
    routineId: text('routine_id')
      .notNull()
      .references(() => routines.id, { onDelete: 'cascade' }),
    habitId: text('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    position: integer('position').notNull().default(0),
  },
  (table) => [
    uniqueIndex('routine_items_routine_habit_uidx').on(table.routineId, table.habitId),
    index('routine_items_routine_idx').on(table.routineId),
  ],
);
