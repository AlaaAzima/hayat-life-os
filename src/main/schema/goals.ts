import { index, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { lifeAreas } from './life';

export const goals = sqliteTable(
  'goals',
  {
    id: text('id').primaryKey(),
    lifeAreaId: text('life_area_id')
      .notNull()
      .references(() => lifeAreas.id, { onDelete: 'restrict' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    horizon: text('horizon', { enum: ['annual', 'quarterly', 'monthly'] })
      .notNull()
      .default('quarterly'),
    priority: text('priority', { enum: ['low', 'medium', 'high', 'critical'] })
      .notNull()
      .default('medium'),
    targetDate: text('target_date'),
    status: text('status', { enum: ['active', 'completed', 'paused', 'archived'] })
      .notNull()
      .default('active'),
    progress: real('progress').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('goals_life_area_idx').on(table.lifeAreaId),
    index('goals_status_idx').on(table.status),
    index('goals_target_date_idx').on(table.targetDate),
  ],
);

export const goalMilestones = sqliteTable(
  'goal_milestones',
  {
    id: text('id').primaryKey(),
    goalId: text('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    dueDate: text('due_date'),
    status: text('status', { enum: ['pending', 'completed'] })
      .notNull()
      .default('pending'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('goal_milestones_goal_idx').on(table.goalId)],
);
