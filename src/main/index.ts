import { join } from 'node:path';
import { app, dialog } from 'electron';
import { IPC_CHANNELS } from '@shared/ipc/channels';
import { BackupRepository } from './backup/backup.repository';
import { BackupService } from './backup/backup.service';
import { DatabaseHandle } from './db/connection';
import { AppError, mapUnknownError } from './db/errors';
import { applyMigrations, resolveMigrationsFolder } from './db/migrate';
import { registerIpcHandlers, type IpcServiceHandlers } from './ipc/register';
import { GoalsRepository } from './repositories/goals.repository';
import { LifeRepository } from './repositories/life.repository';
import { ProjectsRepository } from './repositories/projects.repository';
import { SettingsRepository } from './repositories/settings.repository';
import { SystemStatusRepository } from './repositories/system-status.repository';
import { TasksRepository } from './repositories/tasks.repository';
import { AppStatusService } from './services/app-status.service';
import { GoalsService } from './services/goals.service';
import { LifeService } from './services/life.service';
import { OverviewService } from './services/overview.service';
import { ProjectsService } from './services/projects.service';
import { SettingsService } from './services/settings.service';
import { TasksService } from './services/tasks.service';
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
      rendererFilePath: join(__dirname, '../renderer/index.html'),
    };

    if (app.isPackaged && app.commandLine.hasSwitch('remote-debugging-port')) {
      dialog.showErrorBox('HAYAT', 'Remote debugging is disabled in production builds.');
      app.exit(1);
      return;
    }

    const filePath = join(app.getPath('userData'), 'hayat.db');
    let migrationsFolder: string;
    try {
      migrationsFolder = resolveMigrationsFolder({
        isPackaged: app.isPackaged,
        appPath: app.getAppPath(),
        mainDir: __dirname,
        resourcesPath: process.resourcesPath,
      });
    } catch (error) {
      const failure = error instanceof AppError ? error : mapUnknownError(error);
      dialog.showErrorBox('HAYAT failed to start', failure.message);
      app.exit(1);
      return;
    }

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

      const lifeRepository = new LifeRepository(handle);
      const goalsRepository = new GoalsRepository(handle);
      const projectsRepository = new ProjectsRepository(handle);
      const tasksRepository = new TasksRepository(handle);

      const lifeService = new LifeService(lifeRepository, goalsRepository, tasksRepository);
      const goalsService = new GoalsService(goalsRepository, lifeRepository);
      const projectsService = new ProjectsService(
        projectsRepository,
        goalsRepository,
        tasksRepository,
      );
      const tasksService = new TasksService(tasksRepository, lifeRepository, projectsRepository);
      const overviewService = new OverviewService(
        lifeService,
        goalsService,
        projectsService,
        tasksService,
      );

      const services: IpcServiceHandlers = {
        [IPC_CHANNELS.APP_GET_SYSTEM_STATUS]: () => appStatusService.getSystemStatus(),
        [IPC_CHANNELS.SETTINGS_GET]: ({ key }) => settingsService.get(key),
        [IPC_CHANNELS.SETTINGS_SET]: ({ key, value }) => settingsService.set(key, value),
        [IPC_CHANNELS.BACKUP_CREATE]: ({ destinationPath }) =>
          backupService.createBackup(destinationPath),
        [IPC_CHANNELS.BACKUP_RESTORE]: ({ filePath: backupPath, confirm }) =>
          backupService.restoreBackup(backupPath, confirm),

        [IPC_CHANNELS.OVERVIEW_GET]: () => overviewService.getSummary(),

        [IPC_CHANNELS.LIFE_LIST_AREAS]: ({ includeArchived }) =>
          lifeService.listAreas(includeArchived),
        [IPC_CHANNELS.LIFE_CREATE_AREA]: (input) => lifeService.createArea(input),
        [IPC_CHANNELS.LIFE_UPDATE_AREA]: (input) => lifeService.updateArea(input),
        [IPC_CHANNELS.LIFE_LIST_VISIONS]: () => lifeService.listVisions(),
        [IPC_CHANNELS.LIFE_CREATE_VISION]: (input) => lifeService.createVision(input),
        [IPC_CHANNELS.LIFE_UPDATE_VISION]: (input) => lifeService.updateVision(input),
        [IPC_CHANNELS.LIFE_DELETE_VISION]: ({ id }) => lifeService.deleteVision(id),

        [IPC_CHANNELS.GOALS_LIST]: (input) => goalsService.listGoals(input),
        [IPC_CHANNELS.GOALS_CREATE]: (input) => goalsService.createGoal(input),
        [IPC_CHANNELS.GOALS_UPDATE]: (input) => goalsService.updateGoal(input),
        [IPC_CHANNELS.GOALS_CREATE_MILESTONE]: (input) => goalsService.createMilestone(input),
        [IPC_CHANNELS.GOALS_UPDATE_MILESTONE]: (input) => goalsService.updateMilestone(input),
        [IPC_CHANNELS.GOALS_DELETE_MILESTONE]: ({ id }) => goalsService.deleteMilestone(id),

        [IPC_CHANNELS.PROJECTS_LIST]: (input) => projectsService.listProjects(input),
        [IPC_CHANNELS.PROJECTS_CREATE]: (input) => projectsService.createProject(input),
        [IPC_CHANNELS.PROJECTS_UPDATE]: (input) => projectsService.updateProject(input),
        [IPC_CHANNELS.PROJECTS_CREATE_MILESTONE]: (input) => projectsService.createMilestone(input),
        [IPC_CHANNELS.PROJECTS_UPDATE_MILESTONE]: (input) => projectsService.updateMilestone(input),
        [IPC_CHANNELS.PROJECTS_DELETE_MILESTONE]: ({ id }) => projectsService.deleteMilestone(id),

        [IPC_CHANNELS.TASKS_LIST]: (input) => tasksService.listTasks(input),
        [IPC_CHANNELS.TASKS_CREATE]: (input) => tasksService.createTask(input),
        [IPC_CHANNELS.TASKS_UPDATE]: (input) => tasksService.updateTask(input),
        [IPC_CHANNELS.TASKS_POSTPONE]: (input) => tasksService.postponeTask(input),
        [IPC_CHANNELS.TASKS_ADD_DEPENDENCY]: (input) => tasksService.addDependency(input),
        [IPC_CHANNELS.TASKS_REMOVE_DEPENDENCY]: (input) => tasksService.removeDependency(input),
        [IPC_CHANNELS.TASKS_DELETE]: ({ id }) => tasksService.deleteTask(id),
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
