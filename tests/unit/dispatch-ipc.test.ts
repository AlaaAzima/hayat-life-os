import { describe, expect, it } from 'vitest';
import { IPC_CHANNELS } from '@shared/ipc/channels';
import { dispatchIpc } from '@main/ipc/register';
import { AppError } from '@main/db/errors';

describe('dispatchIpc', () => {
  it('rejects unauthorized renderer senders before parsing', async () => {
    let called = false;
    const result = await dispatchIpc(
      IPC_CHANNELS.SETTINGS_GET,
      { key: 'theme' },
      false,
      () => {
        called = true;
        return { value: 'dark' };
      },
    );
    expect(called).toBe(false);
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('UNAUTHORIZED_SENDER');
    }
  });

  it('rejects invalid request payloads with structured validation errors', async () => {
    const result = await dispatchIpc(
      IPC_CHANNELS.SETTINGS_SET,
      { key: 'theme', value: 'invalid-theme' },
      true,
      () => ({ key: 'theme', value: 'dark' }),
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('VALIDATION_ERROR');
      expect(result.error.details).toEqual({ fields: ['value'] });
    }
  });

  it('serializes thrown AppErrors without leaking filesystem paths', async () => {
    const result = await dispatchIpc(
      IPC_CHANNELS.BACKUP_CREATE,
      { destinationPath: 'C:\\secret\\private\\hayat.db' },
      true,
      () => {
        throw new AppError('IO_ERROR', 'A file operation could not be completed.');
      },
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toEqual({
        code: 'IO_ERROR',
        message: 'A file operation could not be completed.',
      });
    }
  });

  it('rejects responses that violate the output contract', async () => {
    const result = await dispatchIpc(
      IPC_CHANNELS.SETTINGS_GET,
      { key: 'theme' },
      true,
      () => ({ value: 42 }) as never,
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INTERNAL_ERROR');
    }
  });

  it('returns validated success data', async () => {
    const result = await dispatchIpc(
      IPC_CHANNELS.SETTINGS_SET,
      { key: 'theme', value: 'light' },
      true,
      ({ key, value }) => ({ key, value }),
    );
    expect(result).toEqual({ ok: true, data: { key: 'theme', value: 'light' } });
  });
});
