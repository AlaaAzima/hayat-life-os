import { join } from 'node:path';
import { app, dialog } from 'electron';
import { IPC_CHANNELS } from '@shared/ipc/channels';
import { BackupRepository } from './backup/backup.repository';
import { BackupService } from './backup/backup.service';
import { DatabaseHandle } from './db/connection';
import { AppError, mapUnknownError } from './db/errors';
import { applyMigrations, resolveMigrationsFolder } from './db/migrate';
import { registerIpcHandlers, type IpcServiceHandlers } from './ipc/register';
import { HayatMcpHost } from './mcp/hayat-mcp-server';
import { AiRepository } from './repositories/ai.repository';
import { FocusRepository } from './repositories/focus.repository';
import { GoalsRepository } from './repositories/goals.repository';
import { HabitsRepository } from './repositories/habits.repository';
import { JournalRepository } from './repositories/journal.repository';
import { LifeRepository } from './repositories/life.repository';
import { PlannerRepository } from './repositories/planner.repository';
import { ProjectsRepository } from './repositories/projects.repository';
import { SettingsRepository } from './repositories/settings.repository';
import { SystemStatusRepository } from './repositories/system-status.repository';
import { TasksRepository } from './repositories/tasks.repository';
import { WellbeingRepository } from './repositories/wellbeing.repository';
import { ElectronSecretStore } from './security/secrets';
import { AiService } from './services/ai.service';
import { AnalyticsService } from './services/analytics.service';
import { AppStatusService } from './services/app-status.service';
import { FocusService } from './services/focus.service';
import { GoalsService } from './services/goals.service';
import { HabitsService } from './services/habits.service';
import { JournalService } from './services/journal.service';
import { LifeService } from './services/life.service';
import { OverviewService } from './services/overview.service';
import { PlannerService } from './services/planner.service';
import { ProjectsService } from './services/projects.service';
import { SettingsService } from './services/settings.service';
import { TasksService } from './services/tasks.service';
import { WellbeingService } from './services/wellbeing.service';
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
      const plannerRepository = new PlannerRepository(handle);
      const focusRepository = new FocusRepository(handle);
      const habitsRepository = new HabitsRepository(handle);
      const wellbeingRepository = new WellbeingRepository(handle);
      const journalRepository = new JournalRepository(handle);

      const lifeService = new LifeService(lifeRepository, goalsRepository, tasksRepository);
      const goalsService = new GoalsService(goalsRepository, lifeRepository);
      const projectsService = new ProjectsService(
        projectsRepository,
        goalsRepository,
        tasksRepository,
      );
      const tasksService = new TasksService(tasksRepository, lifeRepository, projectsRepository);
      const plannerService = new PlannerService(plannerRepository, tasksRepository);
      plannerService.initializeDefaults();
      const focusService = new FocusService(focusRepository, tasksRepository);
      const habitsService = new HabitsService(habitsRepository, lifeRepository);
      const wellbeingService = new WellbeingService(wellbeingRepository);
      const journalService = new JournalService(
        journalRepository,
        lifeRepository,
        tasksRepository,
        focusRepository,
        habitsRepository,
        wellbeingRepository,
      );

      const overviewService = new OverviewService(
        lifeService,
        goalsService,
        projectsService,
        tasksService,
        plannerService,
        focusService,
        habitsService,
      );
      const analyticsService = new AnalyticsService(
        lifeRepository,
        goalsRepository,
        projectsRepository,
        tasksRepository,
        plannerRepository,
        focusRepository,
        habitsRepository,
        goalsService,
        projectsService,
        habitsService,
        undefined,
        wellbeingRepository,
      );

      const aiRepository = new AiRepository(handle);
      const mcpHost = new HayatMcpHost({
        lifeService,
        goalsService,
        projectsService,
        tasksService,
        plannerService,
        habitsService,
        overviewService,
        analyticsService,
        wellbeingService,
        journalService,
      });
      const aiService = new AiService(
        aiRepository,
        mcpHost,
        plannerService,
        new ElectronSecretStore(),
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

        [IPC_CHANNELS.PLANNER_GET_OVERVIEW]: (input) => plannerService.getOverview(input),
        [IPC_CHANNELS.PLANNER_SET_AVAILABILITY_RULE]: (input) =>
          plannerService.setAvailabilityRule(input),
        [IPC_CHANNELS.PLANNER_CREATE_EVENT]: (input) => plannerService.createCalendarEvent(input),
        [IPC_CHANNELS.PLANNER_DELETE_EVENT]: ({ id }) => plannerService.deleteCalendarEvent(id),
        [IPC_CHANNELS.PLANNER_CREATE_TIME_BLOCK]: (input) => plannerService.createTimeBlock(input),
        [IPC_CHANNELS.PLANNER_UPDATE_TIME_BLOCK]: (input) => plannerService.updateTimeBlock(input),
        [IPC_CHANNELS.PLANNER_DELETE_TIME_BLOCK]: ({ id }) => plannerService.deleteTimeBlock(id),
        [IPC_CHANNELS.PLANNER_GENERATE_PROPOSAL]: (input) => plannerService.generateProposal(input),
        [IPC_CHANNELS.PLANNER_APPLY_PROPOSAL]: (input) => plannerService.applyProposal(input),

        [IPC_CHANNELS.FOCUS_GET_STATE]: (input) => focusService.getState(input),
        [IPC_CHANNELS.FOCUS_START]: (input) => focusService.startSession(input),
        [IPC_CHANNELS.FOCUS_PAUSE]: ({ sessionId }) => focusService.pauseSession(sessionId),
        [IPC_CHANNELS.FOCUS_RESUME]: ({ sessionId }) => focusService.resumeSession(sessionId),
        [IPC_CHANNELS.FOCUS_STOP]: (input) => focusService.stopSession(input),
        [IPC_CHANNELS.FOCUS_LOG_INTERRUPTION]: (input) => focusService.logInterruption(input),

        [IPC_CHANNELS.HABITS_LIST]: (input) => habitsService.listHabits(input),
        [IPC_CHANNELS.HABITS_CREATE]: (input) => habitsService.createHabit(input),
        [IPC_CHANNELS.HABITS_UPDATE]: (input) => habitsService.updateHabit(input),
        [IPC_CHANNELS.HABITS_LOG]: (input) => habitsService.logHabit(input),
        [IPC_CHANNELS.ROUTINES_CREATE]: (input) => habitsService.createRoutine(input),
        [IPC_CHANNELS.ROUTINES_UPDATE]: (input) => habitsService.updateRoutine(input),
        [IPC_CHANNELS.ROUTINES_DELETE]: ({ id }) => habitsService.deleteRoutine(id),

        [IPC_CHANNELS.ANALYTICS_GET_REPORT]: (input) => analyticsService.getReport(input),

        [IPC_CHANNELS.AI_GET_STATE]: (input) => aiService.getState(input),
        [IPC_CHANNELS.AI_UPDATE_CONFIG]: (input) => aiService.updateConfig(input),
        [IPC_CHANNELS.AI_CREATE_CONVERSATION]: (input) => aiService.createConversation(input),
        [IPC_CHANNELS.AI_SEND_MESSAGE]: (input) => aiService.sendMessage(input),
        [IPC_CHANNELS.AI_APPROVE_ACTION]: ({ actionId, approve }) =>
          aiService.approveAction(actionId, approve),
        [IPC_CHANNELS.AI_REJECT_ACTION]: ({ actionId }) => aiService.rejectAction(actionId),

        [IPC_CHANNELS.WELLBEING_GET_OVERVIEW]: (input) => wellbeingService.getOverview(input),
        [IPC_CHANNELS.WELLBEING_CREATE_CATEGORY]: (input) => wellbeingService.createCategory(input),
        [IPC_CHANNELS.WELLBEING_UPDATE_CATEGORY]: (input) => wellbeingService.updateCategory(input),
        [IPC_CHANNELS.WELLBEING_LOG_SCREEN_TIME]: (input) => wellbeingService.logScreenTime(input),
        [IPC_CHANNELS.WELLBEING_IMPORT_SCREEN_TIME]: (input) =>
          wellbeingService.importScreenTime(input),
        [IPC_CHANNELS.WELLBEING_DELETE_SCREEN_TIME]: ({ id }) =>
          wellbeingService.deleteScreenTime(id),
        [IPC_CHANNELS.WELLBEING_LOG_DISTRACTION]: (input) => wellbeingService.logDistraction(input),
        [IPC_CHANNELS.WELLBEING_DELETE_DISTRACTION]: ({ id }) =>
          wellbeingService.deleteDistraction(id),
        [IPC_CHANNELS.WELLBEING_START_PHONE_FREE]: (input) =>
          wellbeingService.startPhoneFreeSession(input),
        [IPC_CHANNELS.WELLBEING_STOP_PHONE_FREE]: (input) =>
          wellbeingService.stopPhoneFreeSession(input),
        [IPC_CHANNELS.WELLBEING_SET_USAGE_LIMIT]: (input) => wellbeingService.setUsageLimit(input),
        [IPC_CHANNELS.WELLBEING_DELETE_USAGE_LIMIT]: ({ id }) =>
          wellbeingService.deleteUsageLimit(id),
        [IPC_CHANNELS.WELLBEING_CREATE_REDUCTION_PLAN]: (input) =>
          wellbeingService.createReductionPlan(input),
        [IPC_CHANNELS.WELLBEING_UPDATE_REDUCTION_PLAN]: (input) =>
          wellbeingService.updateReductionPlan(input),

        [IPC_CHANNELS.JOURNAL_GET_OVERVIEW]: (input) => journalService.getOverview(input),
        [IPC_CHANNELS.JOURNAL_CREATE_ENTRY]: (input) => journalService.createEntry(input),
        [IPC_CHANNELS.JOURNAL_UPDATE_ENTRY]: (input) => journalService.updateEntry(input),
        [IPC_CHANNELS.JOURNAL_DELETE_ENTRY]: ({ id }) => journalService.deleteEntry(id),
        [IPC_CHANNELS.JOURNAL_CREATE_GRATITUDE]: (input) => journalService.createGratitude(input),
        [IPC_CHANNELS.JOURNAL_DELETE_GRATITUDE]: ({ id }) => journalService.deleteGratitude(id),
        [IPC_CHANNELS.JOURNAL_CREATE_REVIEW]: (input) => journalService.createReview(input),
        [IPC_CHANNELS.JOURNAL_UPDATE_REVIEW]: (input) => journalService.updateReview(input),
        [IPC_CHANNELS.JOURNAL_DELETE_REVIEW]: ({ id }) => journalService.deleteReview(id),
        [IPC_CHANNELS.JOURNAL_GENERATE_REVIEW_DRAFT]: (input) =>
          journalService.generateReviewDraft(input),
        [IPC_CHANNELS.JOURNAL_CREATE_NOTE]: (input) => journalService.createNote(input),
        [IPC_CHANNELS.JOURNAL_UPDATE_NOTE]: (input) => journalService.updateNote(input),
        [IPC_CHANNELS.JOURNAL_DELETE_NOTE]: ({ id }) => journalService.deleteNote(id),
      };

      registerIpcHandlers(services, policy);
      createMainWindow(policy);

      app.on('before-quit', () => {
        void mcpHost.close();
      });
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
