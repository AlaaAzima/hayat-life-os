import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BackupRepository } from '@main/backup/backup.repository';
import { BackupService } from '@main/backup/backup.service';
import { DatabaseHandle } from '@main/db/connection';
import { applyMigrations } from '@main/db/migrate';
import { SettingsRepository } from '@main/repositories/settings.repository';
import { SystemStatusRepository } from '@main/repositories/system-status.repository';
import { AppStatusService } from '@main/services/app-status.service';
import { SettingsService } from '@main/services/settings.service';

const migrationsFolder = resolve('drizzle');

describe('SQLite foundation (integration)', () => {
  let tempDir: string;
  let handle: DatabaseHandle;
  let settingsService: SettingsService;
  let statusService: AppStatusService;
  let backupService: BackupService;

  beforeEach(() => {
    tempDir = mkdtempSync(join(tmpdir(), 'hayat-test-'));
    handle = new DatabaseHandle(join(tempDir, 'hayat.db'));
    applyMigrations(handle, migrationsFolder);
    const settingsRepository = new SettingsRepository(handle);
    settingsService = new SettingsService(settingsRepository);
    settingsService.initializeDefaults();
    statusService = new AppStatusService(
      {
        appVersion: '0.1.0',
        electronVersion: '45.8.2',
        nodeVersion: process.versions.node,
        databasePath: handle.filePath,
      },
      new SystemStatusRepository(handle),
    );
    backupService = new BackupService({
      handle,
      migrationsFolder,
      repository: new BackupRepository(handle),
    });
  });

  afterEach(() => {
    try {
      handle.close();
    } catch {
      // already closed by a restore test
    }
    rmSync(tempDir, { recursive: true, force: true });
  });

  it('initializes defaults and persists settings and migrations across reopen', () => {
    expect(settingsService.get('theme')).toEqual({ value: 'system' });
    expect(settingsService.get('language')).toEqual({ value: 'en' });
    expect(settingsService.get('sound')).toEqual({ value: 'on' });
    expect(settingsService.set('theme', 'dark')).toEqual({ key: 'theme', value: 'dark' });
    expect(settingsService.set('language', 'ar')).toEqual({ key: 'language', value: 'ar' });
    expect(settingsService.set('sound', 'off')).toEqual({ key: 'sound', value: 'off' });
    expect(() => settingsService.set('theme', 'neon')).toThrowError(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );
    expect(() => settingsService.set('language', 'fr')).toThrowError(
      expect.objectContaining({ code: 'VALIDATION_ERROR' }),
    );

    const status = statusService.getSystemStatus();
    expect(status.appName).toBe('HAYAT');
    expect(status.integrity).toBe('ok');
    expect(status.appliedMigrations).toBe(5);
    expect(status.databaseSizeBytes).toBeGreaterThan(0);

    handle.close();
    handle = new DatabaseHandle(join(tempDir, 'hayat.db'));
    settingsService = new SettingsService(new SettingsRepository(handle));
    expect(settingsService.get('theme')).toEqual({ value: 'dark' });
    expect(settingsService.get('language')).toEqual({ value: 'ar' });
  });

  it('creates a verified backup and restores previous settings', async () => {
    settingsService.set('theme', 'dark');
    const destination = join(tempDir, 'snapshot.db');
    const created = await backupService.createBackup(destination);
    expect(created.filePath).toBe(destination);
    expect(created.sizeBytes).toBeGreaterThan(0);

    settingsService.set('theme', 'light');
    expect(settingsService.get('theme')).toEqual({ value: 'light' });

    const restored = await backupService.restoreBackup(destination, true);
    expect(restored.integrity).toBe('ok');
    expect(settingsService.get('theme')).toEqual({ value: 'dark' });
    expect(statusService.getSystemStatus().integrity).toBe('ok');
  });

  it('requires confirmation and rejects invalid backup files', async () => {
    settingsService.set('theme', 'dark');
    const destination = join(tempDir, 'snapshot.db');
    await backupService.createBackup(destination);

    await expect(backupService.restoreBackup(destination, false)).rejects.toMatchObject({
      code: 'CONFIRMATION_REQUIRED',
    });

    const bogus = join(tempDir, 'bogus.db');
    writeFileSync(bogus, 'not a sqlite database');
    await expect(backupService.restoreBackup(bogus, true)).rejects.toMatchObject({
      code: 'INVALID_BACKUP',
    });
    expect(settingsService.get('theme')).toEqual({ value: 'dark' });
  });

  it('rejects paths outside .db/.sqlite extensions and the active DB', async () => {
    await expect(backupService.createBackup(join(tempDir, 'bad.txt'))).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(backupService.createBackup(handle.filePath)).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
    await expect(backupService.createBackup('relative.db')).rejects.toMatchObject({
      code: 'VALIDATION_ERROR',
    });
  });
});
