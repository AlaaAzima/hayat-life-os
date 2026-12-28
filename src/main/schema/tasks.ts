import { sql } from 'drizzle-orm';
import { check, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { lifeAreas } from './life';
import { projects } from './projects';

export const tasks = sqliteTable(
  'tasks',
  {
    id: text('id').primaryKey(),
    projectId: text('project_id').references(() => projects.id, { onDelete: 'set null' }),
    lifeAreaId: text('life_area_id').references(() => lifeAreas.id, { onDelete: 'set null' }),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    priority: text('priority', { enum: ['low', 'medium', 'high', 'urgent'] })
      .notNull()
      .default('medium'),
    status: text('status', {
      enum: ['inbox', 'pending', 'scheduled', 'in_progress', 'completed', 'postponed', 'cancelled'],
    })
      .notNull()
      .default('inbox'),
    dueDate: text('due_date'),
    originalDueDate: text('original_due_date'),
    estimatedMinutes: integer('estimated_minutes'),
    actualMinutes: integer('actual_minutes').notNull().default(0),
    completedAt: text('completed_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('tasks_status_idx').on(table.status),
    index('tasks_due_date_idx').on(table.dueDate),
    index('tasks_project_idx').on(table.projectId),
    index('tasks_life_area_idx').on(table.lifeAreaId),
    index('tasks_priority_idx').on(table.priority),
  ],
);

export const taskDependencies = sqliteTable(
  'task_dependencies',
  {
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    dependsOnTaskId: text('depends_on_task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.dependsOnTaskId] }),
    index('task_dependencies_dep_idx').on(table.dependsOnTaskId),
    check('task_dependencies_no_self', sql`${table.taskId} <> ${table.dependsOnTaskId}`),
  ],
);

export const taskTags = sqliteTable('task_tags', {
  id: text('id').primaryKey(),
  name: text('name').notNull().unique(),
});

export const taskTagLinks = sqliteTable(
  'task_tag_links',
  {
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    tagId: text('tag_id')
      .notNull()
      .references(() => taskTags.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.taskId, table.tagId] }),
    index('task_tag_links_tag_idx').on(table.tagId),
  ],
);

export const taskHistory = sqliteTable(
  'task_history',
  {
    id: text('id').primaryKey(),
    taskId: text('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    oldStatus: text('old_status'),
    newStatus: text('new_status').notNull(),
    oldDueDate: text('old_due_date'),
    newDueDate: text('new_due_date'),
    reason: text('reason'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('task_history_task_idx').on(table.taskId)],
);
