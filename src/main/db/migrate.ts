import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import { AppError } from './errors';
import type { DatabaseHandle } from './connection';

export interface MigrationsPathInput {
  readonly isPackaged: boolean;
  readonly appPath: string;
  readonly mainDir: string;
  readonly resourcesPath?: string;
}

function hasMigrationsJournal(folder: string): boolean {
  return existsSync(join(folder, 'meta', '_journal.json'));
}

/** Resolves the Drizzle migrations directory across dev, built, and packaged runs. */
export function resolveMigrationsFolder(input: MigrationsPathInput): string {
  const candidates: string[] = [];
  if (input.isPackaged && input.resourcesPath) {
    candidates.push(join(input.resourcesPath, 'drizzle'));
  }
  candidates.push(join(input.appPath, 'drizzle'));
  candidates.push(resolve(input.mainDir, '..', '..', 'drizzle'));

  for (const candidate of candidates) {
    if (hasMigrationsJournal(candidate)) {
      return candidate;
    }
  }

  throw new AppError('IO_ERROR', 'Database migrations folder could not be located.');
}

export function applyMigrations(handle: DatabaseHandle, migrationsFolder: string): void {
  migrate(handle.db, { migrationsFolder });
}

export function getAppliedMigrationCount(handle: DatabaseHandle): number {
  const row = handle.sqlite.prepare('SELECT count(*) AS count FROM __drizzle_migrations').get() as
    { count: number } | undefined;
  return row?.count ?? 0;
}
