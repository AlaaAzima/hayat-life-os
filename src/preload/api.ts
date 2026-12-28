import { contextBridge, ipcRenderer } from 'electron';
import { IPC_API_VERSION, IPC_CHANNELS, type IpcChannel } from '@shared/ipc/channels';
import type { SettingKey } from '@shared/ipc/contracts';
import type { IpcRequest, IpcResponse } from '@shared/ipc/contracts';
import type { IpcResult } from '@shared/ipc/errors';
import type { HayatApi } from '@shared/ipc/api';

function invoke<C extends IpcChannel>(
  channel: C,
  payload: IpcRequest<C>,
): Promise<IpcResult<IpcResponse<C>>> {
  return ipcRenderer.invoke(channel, payload) as Promise<IpcResult<IpcResponse<C>>>;
}

export const hayatApi: HayatApi = Object.freeze({
  version: IPC_API_VERSION,
  getSystemStatus: () => invoke(IPC_CHANNELS.APP_GET_SYSTEM_STATUS, {}),
  getSetting: (key: SettingKey) => invoke(IPC_CHANNELS.SETTINGS_GET, { key }),
  setSetting: (key: SettingKey, value: string) =>
    invoke(IPC_CHANNELS.SETTINGS_SET, { key, value }),
  createBackup: (destinationPath: string) =>
    invoke(IPC_CHANNELS.BACKUP_CREATE, { destinationPath }),
  restoreBackup: (filePath: string, confirm: true) =>
    invoke(IPC_CHANNELS.BACKUP_RESTORE, { filePath, confirm }),
});

export function exposeHayatApi(): void {
  contextBridge.exposeInMainWorld('hayatApi', hayatApi);
}
