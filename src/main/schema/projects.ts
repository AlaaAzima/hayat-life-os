import { index, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { goals } from './goals';

export const projects = sqliteTable(
  'projects',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    status: text('status', { enum: ['planned', 'active', 'on_hold', 'completed', 'archived'] })
      .notNull()
      .default('active'),
    deadline: text('deadline'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('projects_status_idx').on(table.status),
    index('projects_deadline_idx').on(table.deadline),
  ],
);

export const goalProjects = sqliteTable(
  'goal_projects',
  {
    goalId: text('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.goalId, table.projectId] }),
    index('goal_projects_project_idx').on(table.projectId),
  ],
);

export const projectMilestones = sqliteTable(
  'project_milestones',
  {
    id: text('id').primaryKey(),
    projectId: text('project_id')
      .notNull()
      .references(() => projects.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    dueDate: text('due_date'),
    status: text('status', { enum: ['pending', 'completed'] })
      .notNull()
      .default('pending'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('project_milestones_project_idx').on(table.projectId)],
);
