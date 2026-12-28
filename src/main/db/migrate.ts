import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import type { DatabaseHandle } from './connection';

export function applyMigrations(handle: DatabaseHandle, migrationsFolder: string): void {
  migrate(handle.db, { migrationsFolder });
}

export function getAppliedMigrationCount(handle: DatabaseHandle): number {
  const row = handle.sqlite
    .prepare('SELECT count(*) AS count FROM __drizzle_migrations')
    .get() as { count: number } | undefined;
  return row?.count ?? 0;
}
