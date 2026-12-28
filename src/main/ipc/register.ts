import { ipcMain, type IpcMainInvokeEvent } from 'electron';
import { IPC_CHANNEL_LIST, type IpcChannel } from '@shared/ipc/channels';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { IPC_CONTRACTS, type IpcRequest, type IpcResponse } from '@shared/ipc/contracts';
import { ipcFailure, ipcSuccess, type IpcResult } from '@shared/ipc/errors';
import { AppError, mapUnknownError, validationError } from '../db/errors';
import { isValidRendererSender } from '../security/ipc';
import type { RendererOriginPolicy } from '../security/navigation';

export interface IpcServiceHandlers {
  [IPC_CHANNELS.APP_GET_SYSTEM_STATUS]: (
    payload: IpcRequest<typeof IPC_CHANNELS.APP_GET_SYSTEM_STATUS>,
  ) => IpcResponse<typeof IPC_CHANNELS.APP_GET_SYSTEM_STATUS>;
  [IPC_CHANNELS.SETTINGS_GET]: (
    payload: IpcRequest<typeof IPC_CHANNELS.SETTINGS_GET>,
  ) => IpcResponse<typeof IPC_CHANNELS.SETTINGS_GET>;
  [IPC_CHANNELS.SETTINGS_SET]: (
    payload: IpcRequest<typeof IPC_CHANNELS.SETTINGS_SET>,
  ) => IpcResponse<typeof IPC_CHANNELS.SETTINGS_SET>;
  [IPC_CHANNELS.BACKUP_CREATE]: (
    payload: IpcRequest<typeof IPC_CHANNELS.BACKUP_CREATE>,
  ) => Promise<IpcResponse<typeof IPC_CHANNELS.BACKUP_CREATE>>;
  [IPC_CHANNELS.BACKUP_RESTORE]: (
    payload: IpcRequest<typeof IPC_CHANNELS.BACKUP_RESTORE>,
  ) => Promise<IpcResponse<typeof IPC_CHANNELS.BACKUP_RESTORE>>;
}

export async function dispatchIpc<C extends IpcChannel>(
  channel: C,
  raw: unknown,
  authorized: boolean,
  handler: (payload: IpcRequest<C>) => IpcResponse<C> | Promise<IpcResponse<C>>,
): Promise<IpcResult<IpcResponse<C>>> {
  if (!authorized) {
    return ipcFailure(
      new AppError('UNAUTHORIZED_SENDER', 'IPC request origin is not trusted.').toPayload(),
    );
  }

  const contract = IPC_CONTRACTS[channel];
  const parsed = contract.request.safeParse(raw);
  if (!parsed.success) {
    return ipcFailure(
      validationError('Invalid IPC request payload.', {
        fields: parsed.error.issues.map((issue) => issue.path.join('.')),
      }).toPayload(),
    );
  }

  try {
    const data = await handler(parsed.data as IpcRequest<C>);
    const validated = contract.response.safeParse(data);
    if (!validated.success) {
      return ipcFailure(
        new AppError('INTERNAL_ERROR', 'IPC response failed contract validation.').toPayload(),
      );
    }
    return ipcSuccess(validated.data as IpcResponse<C>);
  } catch (error) {
    return ipcFailure(mapUnknownError(error).toPayload());
  }
}

export function registerIpcHandlers(
  services: IpcServiceHandlers,
  policy: RendererOriginPolicy,
): void {
  for (const channel of IPC_CHANNEL_LIST) {
    ipcMain.handle(channel, (event: IpcMainInvokeEvent, raw: unknown) => {
      return dispatchIpc(
        channel,
        raw,
        isValidRendererSender(event, policy),
        services[channel] as (payload: IpcRequest<typeof channel>) => IpcResponse<typeof channel>,
      );
    });
  }
}
