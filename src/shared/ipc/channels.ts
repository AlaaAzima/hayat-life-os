export const IPC_CHANNELS = {
  APP_GET_SYSTEM_STATUS: 'app:getSystemStatus',
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
  BACKUP_CREATE: 'backup:create',
  BACKUP_RESTORE: 'backup:restore',
  OVERVIEW_GET: 'overview:get',
  LIFE_LIST_AREAS: 'life:listAreas',
  LIFE_CREATE_AREA: 'life:createArea',
  LIFE_UPDATE_AREA: 'life:updateArea',
  LIFE_LIST_VISIONS: 'life:listVisions',
  LIFE_CREATE_VISION: 'life:createVision',
  LIFE_UPDATE_VISION: 'life:updateVision',
  LIFE_DELETE_VISION: 'life:deleteVision',
  GOALS_LIST: 'goals:list',
  GOALS_CREATE: 'goals:create',
  GOALS_UPDATE: 'goals:update',
  GOALS_CREATE_MILESTONE: 'goals:createMilestone',
  GOALS_UPDATE_MILESTONE: 'goals:updateMilestone',
  GOALS_DELETE_MILESTONE: 'goals:deleteMilestone',
  PROJECTS_LIST: 'projects:list',
  PROJECTS_CREATE: 'projects:create',
  PROJECTS_UPDATE: 'projects:update',
  PROJECTS_CREATE_MILESTONE: 'projects:createMilestone',
  PROJECTS_UPDATE_MILESTONE: 'projects:updateMilestone',
  PROJECTS_DELETE_MILESTONE: 'projects:deleteMilestone',
  TASKS_LIST: 'tasks:list',
  TASKS_CREATE: 'tasks:create',
  TASKS_UPDATE: 'tasks:update',
  TASKS_POSTPONE: 'tasks:postpone',
  TASKS_ADD_DEPENDENCY: 'tasks:addDependency',
  TASKS_REMOVE_DEPENDENCY: 'tasks:removeDependency',
  TASKS_DELETE: 'tasks:delete',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];

export const IPC_CHANNEL_LIST: readonly IpcChannel[] = Object.values(IPC_CHANNELS);

export const IPC_API_VERSION = 1 as const;
