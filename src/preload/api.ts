import { contextBridge, ipcRenderer } from 'electron';
import { IPC_API_VERSION, IPC_CHANNELS, type IpcChannel } from '@shared/ipc/channels';
import type { IpcRequest, IpcResponse, SettingKey } from '@shared/ipc/contracts';
import type { IpcResult } from '@shared/ipc/errors';
import type { HayatApi } from '@shared/ipc/api';

function invoke<C extends IpcChannel>(
  channel: C,
  payload: IpcRequest<C>,
): Promise<IpcResult<IpcResponse<C>>> {
  return ipcRenderer.invoke(channel, payload) as Promise<IpcResult<IpcResponse<C>>>;
}

const apiImpl: HayatApi = {
  version: IPC_API_VERSION,
  getSystemStatus: () => invoke(IPC_CHANNELS.APP_GET_SYSTEM_STATUS, {}),
  getSetting: (key: SettingKey) => invoke(IPC_CHANNELS.SETTINGS_GET, { key }),
  setSetting: (
    key: IpcRequest<typeof IPC_CHANNELS.SETTINGS_SET>['key'],
    value: IpcRequest<typeof IPC_CHANNELS.SETTINGS_SET>['value'],
  ) =>
    invoke(IPC_CHANNELS.SETTINGS_SET, { key, value } as IpcRequest<
      typeof IPC_CHANNELS.SETTINGS_SET
    >),
  createBackup: (destinationPath: string) =>
    invoke(IPC_CHANNELS.BACKUP_CREATE, { destinationPath }),
  restoreBackup: (filePath: string, confirm: true) =>
    invoke(IPC_CHANNELS.BACKUP_RESTORE, { filePath, confirm }),

  getOverview: () => invoke(IPC_CHANNELS.OVERVIEW_GET, {}),

  listLifeAreas: (input = {}) => invoke(IPC_CHANNELS.LIFE_LIST_AREAS, input),
  createLifeArea: (input) => invoke(IPC_CHANNELS.LIFE_CREATE_AREA, input),
  updateLifeArea: (input) => invoke(IPC_CHANNELS.LIFE_UPDATE_AREA, input),
  listLifeVisions: () => invoke(IPC_CHANNELS.LIFE_LIST_VISIONS, {}),
  createLifeVision: (input) => invoke(IPC_CHANNELS.LIFE_CREATE_VISION, input),
  updateLifeVision: (input) => invoke(IPC_CHANNELS.LIFE_UPDATE_VISION, input),
  deleteLifeVision: (id) => invoke(IPC_CHANNELS.LIFE_DELETE_VISION, { id }),

  listGoals: (input = {}) => invoke(IPC_CHANNELS.GOALS_LIST, input),
  createGoal: (input) => invoke(IPC_CHANNELS.GOALS_CREATE, input),
  updateGoal: (input) => invoke(IPC_CHANNELS.GOALS_UPDATE, input),
  createGoalMilestone: (input) => invoke(IPC_CHANNELS.GOALS_CREATE_MILESTONE, input),
  updateGoalMilestone: (input) => invoke(IPC_CHANNELS.GOALS_UPDATE_MILESTONE, input),
  deleteGoalMilestone: (id) => invoke(IPC_CHANNELS.GOALS_DELETE_MILESTONE, { id }),

  listProjects: (input = {}) => invoke(IPC_CHANNELS.PROJECTS_LIST, input),
  createProject: (input) => invoke(IPC_CHANNELS.PROJECTS_CREATE, input),
  updateProject: (input) => invoke(IPC_CHANNELS.PROJECTS_UPDATE, input),
  createProjectMilestone: (input) => invoke(IPC_CHANNELS.PROJECTS_CREATE_MILESTONE, input),
  updateProjectMilestone: (input) => invoke(IPC_CHANNELS.PROJECTS_UPDATE_MILESTONE, input),
  deleteProjectMilestone: (id) => invoke(IPC_CHANNELS.PROJECTS_DELETE_MILESTONE, { id }),

  listTasks: (input = {}) => invoke(IPC_CHANNELS.TASKS_LIST, input),
  createTask: (input) => invoke(IPC_CHANNELS.TASKS_CREATE, input),
  updateTask: (input) => invoke(IPC_CHANNELS.TASKS_UPDATE, input),
  postponeTask: (input) => invoke(IPC_CHANNELS.TASKS_POSTPONE, input),
  addTaskDependency: (input) => invoke(IPC_CHANNELS.TASKS_ADD_DEPENDENCY, input),
  removeTaskDependency: (input) => invoke(IPC_CHANNELS.TASKS_REMOVE_DEPENDENCY, input),
  deleteTask: (id) => invoke(IPC_CHANNELS.TASKS_DELETE, { id }),

  getPlannerOverview: (input) => invoke(IPC_CHANNELS.PLANNER_GET_OVERVIEW, input),
  setAvailabilityRule: (input) => invoke(IPC_CHANNELS.PLANNER_SET_AVAILABILITY_RULE, input),
  createCalendarEvent: (input) => invoke(IPC_CHANNELS.PLANNER_CREATE_EVENT, input),
  deleteCalendarEvent: (id) => invoke(IPC_CHANNELS.PLANNER_DELETE_EVENT, { id }),
  createTimeBlock: (input) => invoke(IPC_CHANNELS.PLANNER_CREATE_TIME_BLOCK, input),
  updateTimeBlock: (input) => invoke(IPC_CHANNELS.PLANNER_UPDATE_TIME_BLOCK, input),
  deleteTimeBlock: (id) => invoke(IPC_CHANNELS.PLANNER_DELETE_TIME_BLOCK, { id }),
  generatePlanProposal: (input) => invoke(IPC_CHANNELS.PLANNER_GENERATE_PROPOSAL, input),
  applyPlanProposal: (input) => invoke(IPC_CHANNELS.PLANNER_APPLY_PROPOSAL, input),

  getFocusState: (input = {}) => invoke(IPC_CHANNELS.FOCUS_GET_STATE, input),
  startFocusSession: (input = {}) => invoke(IPC_CHANNELS.FOCUS_START, input),
  pauseFocusSession: (sessionId) => invoke(IPC_CHANNELS.FOCUS_PAUSE, { sessionId }),
  resumeFocusSession: (sessionId) => invoke(IPC_CHANNELS.FOCUS_RESUME, { sessionId }),
  stopFocusSession: (input) => invoke(IPC_CHANNELS.FOCUS_STOP, input),
  logFocusInterruption: (input) => invoke(IPC_CHANNELS.FOCUS_LOG_INTERRUPTION, input),

  listHabits: (input = {}) => invoke(IPC_CHANNELS.HABITS_LIST, input),
  createHabit: (input) => invoke(IPC_CHANNELS.HABITS_CREATE, input),
  updateHabit: (input) => invoke(IPC_CHANNELS.HABITS_UPDATE, input),
  logHabit: (input) => invoke(IPC_CHANNELS.HABITS_LOG, input),
  createRoutine: (input) => invoke(IPC_CHANNELS.ROUTINES_CREATE, input),
  updateRoutine: (input) => invoke(IPC_CHANNELS.ROUTINES_UPDATE, input),
  deleteRoutine: (id) => invoke(IPC_CHANNELS.ROUTINES_DELETE, { id }),

  getAnalyticsReport: (input) => invoke(IPC_CHANNELS.ANALYTICS_GET_REPORT, input),

  getAiState: (input = {}) => invoke(IPC_CHANNELS.AI_GET_STATE, input),
  updateAiConfig: (input) => invoke(IPC_CHANNELS.AI_UPDATE_CONFIG, input),
  createAiConversation: (input = {}) => invoke(IPC_CHANNELS.AI_CREATE_CONVERSATION, input),
  sendAiMessage: (input) => invoke(IPC_CHANNELS.AI_SEND_MESSAGE, input),
  approveAiAction: (actionId, approve) =>
    invoke(IPC_CHANNELS.AI_APPROVE_ACTION, { actionId, approve }),
  rejectAiAction: (actionId) => invoke(IPC_CHANNELS.AI_REJECT_ACTION, { actionId }),

  getWellbeingOverview: (input = {}) => invoke(IPC_CHANNELS.WELLBEING_GET_OVERVIEW, input),
  createAppCategory: (input) => invoke(IPC_CHANNELS.WELLBEING_CREATE_CATEGORY, input),
  updateAppCategory: (input) => invoke(IPC_CHANNELS.WELLBEING_UPDATE_CATEGORY, input),
  logScreenTime: (input) => invoke(IPC_CHANNELS.WELLBEING_LOG_SCREEN_TIME, input),
  importScreenTime: (input) => invoke(IPC_CHANNELS.WELLBEING_IMPORT_SCREEN_TIME, input),
  deleteScreenTime: (id) => invoke(IPC_CHANNELS.WELLBEING_DELETE_SCREEN_TIME, { id }),
  logDistraction: (input) => invoke(IPC_CHANNELS.WELLBEING_LOG_DISTRACTION, input),
  deleteDistraction: (id) => invoke(IPC_CHANNELS.WELLBEING_DELETE_DISTRACTION, { id }),
  startPhoneFreeSession: (input = {}) => invoke(IPC_CHANNELS.WELLBEING_START_PHONE_FREE, input),
  stopPhoneFreeSession: (input) => invoke(IPC_CHANNELS.WELLBEING_STOP_PHONE_FREE, input),
  setUsageLimit: (input) => invoke(IPC_CHANNELS.WELLBEING_SET_USAGE_LIMIT, input),
  deleteUsageLimit: (id) => invoke(IPC_CHANNELS.WELLBEING_DELETE_USAGE_LIMIT, { id }),
  createReductionPlan: (input) => invoke(IPC_CHANNELS.WELLBEING_CREATE_REDUCTION_PLAN, input),
  updateReductionPlan: (input) => invoke(IPC_CHANNELS.WELLBEING_UPDATE_REDUCTION_PLAN, input),

  getJournalOverview: (input = {}) => invoke(IPC_CHANNELS.JOURNAL_GET_OVERVIEW, input),
  createJournalEntry: (input) => invoke(IPC_CHANNELS.JOURNAL_CREATE_ENTRY, input),
  updateJournalEntry: (input) => invoke(IPC_CHANNELS.JOURNAL_UPDATE_ENTRY, input),
  deleteJournalEntry: (id) => invoke(IPC_CHANNELS.JOURNAL_DELETE_ENTRY, { id }),
  createGratitudeEntry: (input) => invoke(IPC_CHANNELS.JOURNAL_CREATE_GRATITUDE, input),
  deleteGratitudeEntry: (id) => invoke(IPC_CHANNELS.JOURNAL_DELETE_GRATITUDE, { id }),
  createReflectionReview: (input) => invoke(IPC_CHANNELS.JOURNAL_CREATE_REVIEW, input),
  updateReflectionReview: (input) => invoke(IPC_CHANNELS.JOURNAL_UPDATE_REVIEW, input),
  deleteReflectionReview: (id) => invoke(IPC_CHANNELS.JOURNAL_DELETE_REVIEW, { id }),
  generateReviewDraft: (input) => invoke(IPC_CHANNELS.JOURNAL_GENERATE_REVIEW_DRAFT, input),
  createPersonalNote: (input) => invoke(IPC_CHANNELS.JOURNAL_CREATE_NOTE, input),
  updatePersonalNote: (input) => invoke(IPC_CHANNELS.JOURNAL_UPDATE_NOTE, input),
  deletePersonalNote: (id) => invoke(IPC_CHANNELS.JOURNAL_DELETE_NOTE, { id }),
};

export const hayatApi: HayatApi = Object.freeze(apiImpl);

export function exposeHayatApi(): void {
  contextBridge.exposeInMainWorld('hayatApi', hayatApi);
}
