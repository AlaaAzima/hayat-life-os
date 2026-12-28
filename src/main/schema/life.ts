import { index, real, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const lifeAreas = sqliteTable(
  'life_areas',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    description: text('description').notNull().default(''),
    icon: text('icon'),
    importanceWeight: real('importance_weight').notNull().default(1.0),
    status: text('status', { enum: ['active', 'archived'] })
      .notNull()
      .default('active'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('life_areas_status_idx').on(table.status)],
);

export const lifeVisions = sqliteTable('life_visions', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  content: text('content').notNull(),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});
