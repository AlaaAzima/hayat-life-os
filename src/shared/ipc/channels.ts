export const IPC_CHANNELS = {
  APP_GET_SYSTEM_STATUS: 'app:getSystemStatus',
  SETTINGS_GET: 'settings:get',
  SETTINGS_SET: 'settings:set',
  BACKUP_CREATE: 'backup:create',
  BACKUP_RESTORE: 'backup:restore',
} as const;

export type IpcChannel = (typeof IPC_CHANNELS)[keyof typeof IPC_CHANNELS];

export const IPC_CHANNEL_LIST: readonly IpcChannel[] = Object.values(IPC_CHANNELS);

export const IPC_API_VERSION = 1 as const;
