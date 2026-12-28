import { closeSync, openSync, readSync, statSync } from 'node:fs';
import Database from 'better-sqlite3';
import { getAppliedMigrationCount } from '../db/migrate';
import type { DatabaseHandle } from '../db/connection';

const SQLITE_HEADER = 'SQLite format 3\0';

export interface BackupInspection {
  readonly valid: boolean;
  readonly integrityMessage: string;
  readonly appliedMigrations: number;
}

export class BackupRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  async snapshot(destinationPath: string): Promise<number> {
    await this.handle.sqlite.backup(destinationPath);
    return statSync(destinationPath).size;
  }

  getMigrationCount(): number {
    return getAppliedMigrationCount(this.handle);
  }

  checkActiveIntegrity(): string {
    return String(this.handle.sqlite.pragma('integrity_check', { simple: true }));
  }

  inspect(filePath: string, expectedMigrations: number): BackupInspection {
    const fd = openSync(filePath, 'r');
    const headerBuffer = Buffer.alloc(16);
    try {
      readSync(fd, headerBuffer, 0, 16, 0);
    } finally {
      closeSync(fd);
    }
    if (headerBuffer.toString('utf8') !== SQLITE_HEADER) {
      return {
        valid: false,
        integrityMessage: 'File is not a SQLite database.',
        appliedMigrations: 0,
      };
    }

    const readonly = new Database(filePath, { readonly: true, fileMustExist: true });
    try {
      const integrityMessage = String(readonly.pragma('integrity_check', { simple: true }));
      const row = readonly.prepare('SELECT count(*) AS count FROM __drizzle_migrations').get() as
        { count: number } | undefined;
      const appliedMigrations = row?.count ?? 0;
      if (integrityMessage !== 'ok') {
        return {
          valid: false,
          integrityMessage: 'Backup failed SQLite integrity check.',
          appliedMigrations,
        };
      }
      if (appliedMigrations !== expectedMigrations) {
        return {
          valid: false,
          integrityMessage: 'Backup schema version does not match this application.',
          appliedMigrations,
        };
      }
      return { valid: true, integrityMessage: 'ok', appliedMigrations };
    } finally {
      readonly.close();
    }
  }
}
