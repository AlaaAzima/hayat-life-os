import type { AppErrorCode, AppErrorPayload } from '@shared/ipc/errors';

export class AppError extends Error {
  readonly code: AppErrorCode;
  readonly details?: Record<string, unknown>;

  constructor(code: AppErrorCode, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'AppError';
    this.code = code;
    this.details = details;
  }

  toPayload(): AppErrorPayload {
    return {
      code: this.code,
      message: this.message,
      ...(this.details ? { details: this.details } : {}),
    };
  }
}

export function isAppError(value: unknown): value is AppError {
  return value instanceof AppError;
}

export function validationError(message: string, details?: Record<string, unknown>): AppError {
  return new AppError('VALIDATION_ERROR', message, details);
}

export function mapDbError(error: unknown): AppError {
  if (isAppError(error)) {
    return error;
  }
  const raw = error instanceof Error ? error.message : String(error);
  if (/SQLITE_CONSTRAINT/i.test(raw)) {
    return new AppError('DB_CONSTRAINT', 'A database constraint prevented this operation.');
  }
  if (/SQLITE_CORRUPT|malformed|database disk image is malformed/i.test(raw)) {
    return new AppError('DB_CORRUPT', 'The local database failed its integrity check.');
  }
  if (/SQLITE_CANTOPEN|SQLITE_BUSY|SQLITE_IOERR|SQLITE_READONLY/i.test(raw)) {
    return new AppError('DB_UNAVAILABLE', 'The local database is currently unavailable.');
  }
  return new AppError('INTERNAL_ERROR', 'An unexpected database error occurred.');
}

export function mapUnknownError(error: unknown): AppError {
  if (isAppError(error)) {
    return error;
  }
  const raw = error instanceof Error ? error.message : String(error);
  if (/ENOENT|EACCES|EPERM|ENOSPC|EISDIR/i.test(raw)) {
    return new AppError('IO_ERROR', 'A file operation could not be completed.');
  }
  return mapDbError(error);
}
