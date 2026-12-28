import type { IpcMainInvokeEvent } from 'electron';
import { isTrustedRendererUrl, type RendererOriginPolicy } from './navigation';

export function isValidRendererSender(
  event: IpcMainInvokeEvent,
  policy: RendererOriginPolicy,
): boolean {
  const frameUrl = event.senderFrame?.url ?? event.sender.getURL();
  return isTrustedRendererUrl(frameUrl, policy);
}
