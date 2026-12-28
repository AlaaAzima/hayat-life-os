import { describe, expect, it } from 'vitest';
import { AppError, mapDbError, mapUnknownError } from '@main/db/errors';

describe('error mapping', () => {
  it('passes AppErrors through unchanged', () => {
    const error = new AppError('NOT_FOUND', 'Setting not found.');
    expect(mapDbError(error)).toBe(error);
    expect(mapUnknownError(error).toPayload()).toEqual({
      code: 'NOT_FOUND',
      message: 'Setting not found.',
    });
  });

  it('maps SQLite failures to structured codes without exposing raw messages', () => {
    expect(
      mapDbError(new Error('SQLITE_CONSTRAINT: UNIQUE constraint failed: app_settings.key')).code,
    ).toBe('DB_CONSTRAINT');
    expect(mapDbError(new Error('SQLITE_CORRUPT: database disk image is malformed')).code).toBe(
      'DB_CORRUPT',
    );
    expect(
      mapDbError(new Error('SQLITE_CANTOPEN: unable to open C:\\Users\\alice\\secret.db')).message,
    ).not.toContain('alice');
  });

  it('maps filesystem failures to IO_ERROR', () => {
    expect(mapUnknownError(new Error('ENOENT: no such file, open C:\\private\\file.db')).code).toBe(
      'IO_ERROR',
    );
  });
});
