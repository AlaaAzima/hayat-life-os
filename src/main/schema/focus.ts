import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';
import { tasks } from './tasks';

export const focusSessions = sqliteTable(
  'focus_sessions',
  {
    id: text('id').primaryKey(),
    taskId: text('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    title: text('title').notNull().default('Focus Session'),
    targetMinutes: integer('target_minutes').notNull().default(25),
    startedAt: text('started_at').notNull(),
    lastResumedAt: text('last_resumed_at'),
    pausedAt: text('paused_at'),
    endedAt: text('ended_at'),
    accumulatedSeconds: integer('accumulated_seconds').notNull().default(0),
    durationMinutes: integer('duration_minutes').notNull().default(0),
    status: text('status', { enum: ['active', 'paused', 'completed', 'interrupted'] })
      .notNull()
      .default('active'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [
    index('focus_sessions_status_idx').on(table.status),
    index('focus_sessions_task_idx').on(table.taskId),
    index('focus_sessions_started_idx').on(table.startedAt),
  ],
);

export const focusInterruptions = sqliteTable(
  'focus_interruptions',
  {
    id: text('id').primaryKey(),
    sessionId: text('session_id')
      .notNull()
      .references(() => focusSessions.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['interruption', 'distraction'] })
      .notNull()
      .default('interruption'),
    reason: text('reason').notNull(),
    occurredAt: text('occurred_at').notNull(),
  },
  (table) => [index('focus_interruptions_session_idx').on(table.sessionId)],
);
