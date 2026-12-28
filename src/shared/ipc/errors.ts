import { z } from 'zod';

export const AppErrorCodeSchema = z.enum([
  'VALIDATION_ERROR',
  'DB_UNAVAILABLE',
  'DB_CONSTRAINT',
  'DB_CORRUPT',
  'NOT_FOUND',
  'IO_ERROR',
  'INVALID_BACKUP',
  'CONFIRMATION_REQUIRED',
  'UNAUTHORIZED_SENDER',
  'UNKNOWN_CHANNEL',
  'AI_PROVIDER_UNAVAILABLE',
  'INTERNAL_ERROR',
]);

export type AppErrorCode = z.infer<typeof AppErrorCodeSchema>;

export const AppErrorPayloadSchema = z.object({
  code: AppErrorCodeSchema,
  message: z.string(),
  details: z.record(z.string(), z.unknown()).optional(),
});

export type AppErrorPayload = z.infer<typeof AppErrorPayloadSchema>;

export type IpcResult<T> = { ok: true; data: T } | { ok: false; error: AppErrorPayload };

export function ipcSuccess<T>(data: T): IpcResult<T> {
  return { ok: true, data };
}

export function ipcFailure(error: AppErrorPayload): IpcResult<never> {
  return { ok: false, error };
}
