import { join } from 'node:path';
import { app, dialog } from 'electron';
import { BackupRepository } from './backup/backup.repository';
import { BackupService } from './backup/backup.service';
import { DatabaseHandle } from './db/connection';
import { AppError, mapUnknownError } from './db/errors';
import { applyMigrations } from './db/migrate';
import { registerIpcHandlers, type IpcServiceHandlers } from './ipc/register';
import { SettingsRepository } from './repositories/settings.repository';
import { SystemStatusRepository } from './repositories/system-status.repository';
import { AppStatusService } from './services/app-status.service';
import { SettingsService } from './services/settings.service';
import { createMainWindow } from './window';
import type { RendererOriginPolicy } from './security/navigation';

const userDataOverride = process.env.HAYAT_USER_DATA_DIR;
if (userDataOverride) {
  app.setPath('userData', userDataOverride);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  void app.whenReady().then(async () => {
    const policy: RendererOriginPolicy = {
      isDev: !app.isPackaged,
      devUrl: process.env.ELECTRON_RENDERER_URL,
    };

    if (app.isPackaged && app.commandLine.hasSwitch('remote-debugging-port')) {
      dialog.showErrorBox('HAYAT', 'Remote debugging is disabled in production builds.');
      app.exit(1);
      return;
    }

    const filePath = join(app.getPath('userData'), 'hayat.db');
    const migrationsFolder = join(app.getAppPath(), 'drizzle');
    const handle = new DatabaseHandle(filePath);

    try {
      applyMigrations(handle, migrationsFolder);
      const settingsRepository = new SettingsRepository(handle);
      const settingsService = new SettingsService(settingsRepository);
      settingsService.initializeDefaults();

      const statusRepository = new SystemStatusRepository(handle);
      const appStatusService = new AppStatusService(
        {
          appVersion: app.getVersion(),
          electronVersion: process.versions.electron ?? 'unknown',
          nodeVersion: process.versions.node,
          databasePath: filePath,
        },
        statusRepository,
      );

      const backupRepository = new BackupRepository(handle);
      const backupService = new BackupService({
        handle,
        migrationsFolder,
        repository: backupRepository,
      });

      const services: IpcServiceHandlers = {
        'app:getSystemStatus': () => appStatusService.getSystemStatus(),
        'settings:get': ({ key }) => settingsService.get(key),
        'settings:set': ({ key, value }) => settingsService.set(key, value),
        'backup:create': ({ destinationPath }) => backupService.createBackup(destinationPath),
        'backup:restore': ({ filePath: backupPath, confirm }) =>
          backupService.restoreBackup(backupPath, confirm),
      };

      registerIpcHandlers(services, policy);
      createMainWindow(policy);
    } catch (error) {
      const failure = error instanceof AppError ? error : mapUnknownError(error);
      dialog.showErrorBox('HAYAT failed to start', failure.message);
      handle.close();
      app.exit(1);
      return;
    }

    app.on('before-quit', () => {
      handle.close();
    });
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
