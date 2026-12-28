import type { IPC_API_VERSION } from './channels';
import type { SettingKey } from './contracts';
import type { IpcResponse } from './contracts';
import type { IpcResult } from './errors';

export interface HayatApi {
  readonly version: typeof IPC_API_VERSION;
  getSystemStatus(): Promise<IpcResult<IpcResponse<'app:getSystemStatus'>>>;
  getSetting(key: SettingKey): Promise<IpcResult<IpcResponse<'settings:get'>>>;
  setSetting(key: SettingKey, value: string): Promise<IpcResult<IpcResponse<'settings:set'>>>;
  createBackup(destinationPath: string): Promise<IpcResult<IpcResponse<'backup:create'>>>;
  restoreBackup(filePath: string, confirm: true): Promise<IpcResult<IpcResponse<'backup:restore'>>>;
}
