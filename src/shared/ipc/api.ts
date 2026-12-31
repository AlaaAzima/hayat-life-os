import type { IPC_API_VERSION, IPC_CHANNELS } from './channels';
import type { IpcRequest, IpcResponse, SettingKey } from './contracts';
import type { IpcResult } from './errors';

export interface HayatApi {
  readonly version: typeof IPC_API_VERSION;
  getSystemStatus(): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.APP_GET_SYSTEM_STATUS>>>;
  getSetting(key: SettingKey): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.SETTINGS_GET>>>;
  setSetting(
    key: IpcRequest<typeof IPC_CHANNELS.SETTINGS_SET>['key'],
    value: IpcRequest<typeof IPC_CHANNELS.SETTINGS_SET>['value'],
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.SETTINGS_SET>>>;
  createBackup(
    destinationPath: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.BACKUP_CREATE>>>;
  restoreBackup(
    filePath: string,
    confirm: true,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.BACKUP_RESTORE>>>;

  getOverview(): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.OVERVIEW_GET>>>;

  listLifeAreas(
    input?: IpcRequest<typeof IPC_CHANNELS.LIFE_LIST_AREAS>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.LIFE_LIST_AREAS>>>;
  createLifeArea(
    input: IpcRequest<typeof IPC_CHANNELS.LIFE_CREATE_AREA>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.LIFE_CREATE_AREA>>>;
  updateLifeArea(
    input: IpcRequest<typeof IPC_CHANNELS.LIFE_UPDATE_AREA>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.LIFE_UPDATE_AREA>>>;
  listLifeVisions(): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.LIFE_LIST_VISIONS>>>;
  createLifeVision(
    input: IpcRequest<typeof IPC_CHANNELS.LIFE_CREATE_VISION>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.LIFE_CREATE_VISION>>>;
  updateLifeVision(
    input: IpcRequest<typeof IPC_CHANNELS.LIFE_UPDATE_VISION>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.LIFE_UPDATE_VISION>>>;
  deleteLifeVision(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.LIFE_DELETE_VISION>>>;

  listGoals(
    input?: IpcRequest<typeof IPC_CHANNELS.GOALS_LIST>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.GOALS_LIST>>>;
  createGoal(
    input: IpcRequest<typeof IPC_CHANNELS.GOALS_CREATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.GOALS_CREATE>>>;
  updateGoal(
    input: IpcRequest<typeof IPC_CHANNELS.GOALS_UPDATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.GOALS_UPDATE>>>;
  createGoalMilestone(
    input: IpcRequest<typeof IPC_CHANNELS.GOALS_CREATE_MILESTONE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.GOALS_CREATE_MILESTONE>>>;
  updateGoalMilestone(
    input: IpcRequest<typeof IPC_CHANNELS.GOALS_UPDATE_MILESTONE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.GOALS_UPDATE_MILESTONE>>>;
  deleteGoalMilestone(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.GOALS_DELETE_MILESTONE>>>;

  listProjects(
    input?: IpcRequest<typeof IPC_CHANNELS.PROJECTS_LIST>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PROJECTS_LIST>>>;
  createProject(
    input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_CREATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PROJECTS_CREATE>>>;
  updateProject(
    input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_UPDATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PROJECTS_UPDATE>>>;
  createProjectMilestone(
    input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_CREATE_MILESTONE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PROJECTS_CREATE_MILESTONE>>>;
  updateProjectMilestone(
    input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_UPDATE_MILESTONE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PROJECTS_UPDATE_MILESTONE>>>;
  deleteProjectMilestone(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PROJECTS_DELETE_MILESTONE>>>;

  listTasks(
    input?: IpcRequest<typeof IPC_CHANNELS.TASKS_LIST>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.TASKS_LIST>>>;
  createTask(
    input: IpcRequest<typeof IPC_CHANNELS.TASKS_CREATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.TASKS_CREATE>>>;
  updateTask(
    input: IpcRequest<typeof IPC_CHANNELS.TASKS_UPDATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.TASKS_UPDATE>>>;
  postponeTask(
    input: IpcRequest<typeof IPC_CHANNELS.TASKS_POSTPONE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.TASKS_POSTPONE>>>;
  addTaskDependency(
    input: IpcRequest<typeof IPC_CHANNELS.TASKS_ADD_DEPENDENCY>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.TASKS_ADD_DEPENDENCY>>>;
  removeTaskDependency(
    input: IpcRequest<typeof IPC_CHANNELS.TASKS_REMOVE_DEPENDENCY>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.TASKS_REMOVE_DEPENDENCY>>>;
  deleteTask(id: string): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.TASKS_DELETE>>>;

  getPlannerOverview(
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_GET_OVERVIEW>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PLANNER_GET_OVERVIEW>>>;
  setAvailabilityRule(
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_SET_AVAILABILITY_RULE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PLANNER_SET_AVAILABILITY_RULE>>>;
  createCalendarEvent(
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_CREATE_EVENT>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PLANNER_CREATE_EVENT>>>;
  deleteCalendarEvent(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PLANNER_DELETE_EVENT>>>;
  createTimeBlock(
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_CREATE_TIME_BLOCK>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PLANNER_CREATE_TIME_BLOCK>>>;
  updateTimeBlock(
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_UPDATE_TIME_BLOCK>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PLANNER_UPDATE_TIME_BLOCK>>>;
  deleteTimeBlock(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PLANNER_DELETE_TIME_BLOCK>>>;
  generatePlanProposal(
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_GENERATE_PROPOSAL>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PLANNER_GENERATE_PROPOSAL>>>;
  applyPlanProposal(
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_APPLY_PROPOSAL>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.PLANNER_APPLY_PROPOSAL>>>;

  getFocusState(
    input?: IpcRequest<typeof IPC_CHANNELS.FOCUS_GET_STATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.FOCUS_GET_STATE>>>;
  startFocusSession(
    input?: IpcRequest<typeof IPC_CHANNELS.FOCUS_START>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.FOCUS_START>>>;
  pauseFocusSession(
    sessionId: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.FOCUS_PAUSE>>>;
  resumeFocusSession(
    sessionId: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.FOCUS_RESUME>>>;
  stopFocusSession(
    input: IpcRequest<typeof IPC_CHANNELS.FOCUS_STOP>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.FOCUS_STOP>>>;
  logFocusInterruption(
    input: IpcRequest<typeof IPC_CHANNELS.FOCUS_LOG_INTERRUPTION>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.FOCUS_LOG_INTERRUPTION>>>;

  listHabits(
    input?: IpcRequest<typeof IPC_CHANNELS.HABITS_LIST>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.HABITS_LIST>>>;
  createHabit(
    input: IpcRequest<typeof IPC_CHANNELS.HABITS_CREATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.HABITS_CREATE>>>;
  updateHabit(
    input: IpcRequest<typeof IPC_CHANNELS.HABITS_UPDATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.HABITS_UPDATE>>>;
  logHabit(
    input: IpcRequest<typeof IPC_CHANNELS.HABITS_LOG>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.HABITS_LOG>>>;
  createRoutine(
    input: IpcRequest<typeof IPC_CHANNELS.ROUTINES_CREATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.ROUTINES_CREATE>>>;
  updateRoutine(
    input: IpcRequest<typeof IPC_CHANNELS.ROUTINES_UPDATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.ROUTINES_UPDATE>>>;
  deleteRoutine(id: string): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.ROUTINES_DELETE>>>;

  getAnalyticsReport(
    input: IpcRequest<typeof IPC_CHANNELS.ANALYTICS_GET_REPORT>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.ANALYTICS_GET_REPORT>>>;

  getAiState(
    input?: IpcRequest<typeof IPC_CHANNELS.AI_GET_STATE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.AI_GET_STATE>>>;
  updateAiConfig(
    input: IpcRequest<typeof IPC_CHANNELS.AI_UPDATE_CONFIG>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.AI_UPDATE_CONFIG>>>;
  createAiConversation(
    input?: IpcRequest<typeof IPC_CHANNELS.AI_CREATE_CONVERSATION>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.AI_CREATE_CONVERSATION>>>;
  sendAiMessage(
    input: IpcRequest<typeof IPC_CHANNELS.AI_SEND_MESSAGE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.AI_SEND_MESSAGE>>>;
  approveAiAction(
    actionId: string,
    approve: true,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.AI_APPROVE_ACTION>>>;
  rejectAiAction(
    actionId: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.AI_REJECT_ACTION>>>;

  getWellbeingOverview(
    input?: IpcRequest<typeof IPC_CHANNELS.WELLBEING_GET_OVERVIEW>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_GET_OVERVIEW>>>;
  createAppCategory(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_CREATE_CATEGORY>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_CREATE_CATEGORY>>>;
  updateAppCategory(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_UPDATE_CATEGORY>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_UPDATE_CATEGORY>>>;
  logScreenTime(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_LOG_SCREEN_TIME>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_LOG_SCREEN_TIME>>>;
  importScreenTime(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_IMPORT_SCREEN_TIME>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_IMPORT_SCREEN_TIME>>>;
  deleteScreenTime(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_DELETE_SCREEN_TIME>>>;
  logDistraction(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_LOG_DISTRACTION>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_LOG_DISTRACTION>>>;
  deleteDistraction(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_DELETE_DISTRACTION>>>;
  startPhoneFreeSession(
    input?: IpcRequest<typeof IPC_CHANNELS.WELLBEING_START_PHONE_FREE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_START_PHONE_FREE>>>;
  stopPhoneFreeSession(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_STOP_PHONE_FREE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_STOP_PHONE_FREE>>>;
  setUsageLimit(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_SET_USAGE_LIMIT>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_SET_USAGE_LIMIT>>>;
  deleteUsageLimit(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_DELETE_USAGE_LIMIT>>>;
  createReductionPlan(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_CREATE_REDUCTION_PLAN>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_CREATE_REDUCTION_PLAN>>>;
  updateReductionPlan(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_UPDATE_REDUCTION_PLAN>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.WELLBEING_UPDATE_REDUCTION_PLAN>>>;

  getJournalOverview(
    input?: IpcRequest<typeof IPC_CHANNELS.JOURNAL_GET_OVERVIEW>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_GET_OVERVIEW>>>;
  createJournalEntry(
    input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_CREATE_ENTRY>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_CREATE_ENTRY>>>;
  updateJournalEntry(
    input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_UPDATE_ENTRY>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_UPDATE_ENTRY>>>;
  deleteJournalEntry(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_DELETE_ENTRY>>>;
  createGratitudeEntry(
    input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_CREATE_GRATITUDE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_CREATE_GRATITUDE>>>;
  deleteGratitudeEntry(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_DELETE_GRATITUDE>>>;
  createReflectionReview(
    input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_CREATE_REVIEW>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_CREATE_REVIEW>>>;
  updateReflectionReview(
    input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_UPDATE_REVIEW>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_UPDATE_REVIEW>>>;
  deleteReflectionReview(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_DELETE_REVIEW>>>;
  generateReviewDraft(
    input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_GENERATE_REVIEW_DRAFT>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_GENERATE_REVIEW_DRAFT>>>;
  createPersonalNote(
    input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_CREATE_NOTE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_CREATE_NOTE>>>;
  updatePersonalNote(
    input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_UPDATE_NOTE>,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_UPDATE_NOTE>>>;
  deletePersonalNote(
    id: string,
  ): Promise<IpcResult<IpcResponse<typeof IPC_CHANNELS.JOURNAL_DELETE_NOTE>>>;
}
