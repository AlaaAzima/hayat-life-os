import { statSync } from 'node:fs';
import type { DatabaseHandle } from '../db/connection';
import { getAppliedMigrationCount } from '../db/migrate';
import { mapDbError, mapUnknownError } from '../db/errors';

export interface DatabaseStats {
  readonly sizeBytes: number;
  readonly integrity: 'ok' | 'error';
  readonly integrityMessage: string;
  readonly appliedMigrations: number;
}

export class SystemStatusRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  getStats(): DatabaseStats {
    let integrityMessage: string;
    let appliedMigrations: number;
    try {
      const result = this.handle.sqlite.pragma('integrity_check', { simple: true });
      integrityMessage = typeof result === 'string' ? result : String(result);
      appliedMigrations = getAppliedMigrationCount(this.handle);
    } catch (error) {
      throw mapDbError(error);
    }

    let sizeBytes: number;
    try {
      sizeBytes = statSync(this.handle.filePath).size;
    } catch (error) {
      throw mapUnknownError(error);
    }

    return {
      sizeBytes,
      integrity: integrityMessage === 'ok' ? 'ok' : 'error',
      integrityMessage,
      appliedMigrations,
    };
  }
}
