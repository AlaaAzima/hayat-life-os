import { existsSync, rmSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import type { BackupCreateResponse, BackupRestoreResponse } from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { AppError, mapUnknownError } from '../db/errors';
import { applyMigrations } from '../db/migrate';
import type { BackupRepository } from './backup.repository';

const ALLOWED_EXTENSIONS = new Set(['.db', '.sqlite']);

export interface BackupServiceDependencies {
  readonly handle: DatabaseHandle;
  readonly migrationsFolder: string;
  readonly repository: BackupRepository;
}

export class BackupService {
  constructor(private readonly deps: BackupServiceDependencies) {}

  private validatePath(rawPath: string, label: string): string {
    if (!rawPath || (!rawPath.startsWith('/') && !/^[A-Za-z]:[\\/]/.test(rawPath))) {
      throw new AppError('VALIDATION_ERROR', `${label} must be an absolute path.`);
    }
    const normalized = resolve(rawPath);
    if (!ALLOWED_EXTENSIONS.has(extname(normalized).toLowerCase())) {
      throw new AppError('VALIDATION_ERROR', `${label} must use a .db or .sqlite extension.`);
    }
    if (normalized === resolve(this.deps.handle.filePath)) {
      throw new AppError('VALIDATION_ERROR', `${label} cannot be the active database file.`);
    }
    return normalized;
  }

  async createBackup(rawDestinationPath: string): Promise<BackupCreateResponse> {
    const destinationPath = this.validatePath(rawDestinationPath, 'Backup destination');
    if (!existsSync(dirname(destinationPath))) {
      throw new AppError('IO_ERROR', 'Backup destination directory does not exist.');
    }
    if (existsSync(destinationPath)) {
      throw new AppError('VALIDATION_ERROR', 'Backup destination already exists.');
    }
    try {
      const sizeBytes = await this.deps.repository.snapshot(destinationPath);
      return { filePath: destinationPath, sizeBytes, createdAt: new Date().toISOString() };
    } catch (error) {
      throw mapUnknownError(error);
    }
  }

  async restoreBackup(rawFilePath: string, confirm: boolean): Promise<BackupRestoreResponse> {
    if (confirm !== true) {
      throw new AppError(
        'CONFIRMATION_REQUIRED',
        'Restoring a backup requires explicit confirmation.',
      );
    }
    const filePath = this.validatePath(rawFilePath, 'Backup file');
    if (!existsSync(filePath)) {
      throw new AppError('INVALID_BACKUP', 'Backup file does not exist.');
    }

    const expectedMigrations = this.deps.repository.getMigrationCount();
    const inspection = this.deps.repository.inspect(filePath, expectedMigrations);
    if (!inspection.valid) {
      throw new AppError('INVALID_BACKUP', inspection.integrityMessage);
    }

    const safetyPath = join(
      dirname(this.deps.handle.filePath),
      `hayat.pre-restore-${Date.now()}.db`,
    );
    let safetyCreated = false;
    try {
      await this.deps.repository.snapshot(safetyPath);
      safetyCreated = true;
      this.deps.handle.replaceDatabaseFile(filePath);
      applyMigrations(this.deps.handle, this.deps.migrationsFolder);
      const postIntegrity = this.deps.repository.checkActiveIntegrity();
      if (postIntegrity !== 'ok') {
        throw new AppError('DB_CORRUPT', 'Restored database failed its integrity check.');
      }
      return { restoredAt: new Date().toISOString(), integrity: 'ok' };
    } catch (error) {
      if (safetyCreated) {
        try {
          this.deps.handle.replaceDatabaseFile(safetyPath);
          applyMigrations(this.deps.handle, this.deps.migrationsFolder);
        } catch {
          throw new AppError(
            'DB_UNAVAILABLE',
            'Backup restore failed and rollback could not be completed.',
          );
        }
      }
      throw mapUnknownError(error);
    } finally {
      if (safetyCreated) {
        rmSync(safetyPath, { force: true });
        rmSync(`${safetyPath}-wal`, { force: true });
        rmSync(`${safetyPath}-shm`, { force: true });
      }
    }
  }
}
