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
}
