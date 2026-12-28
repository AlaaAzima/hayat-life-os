import { describe, expect, it } from 'vitest';
import { IPC_CHANNEL_LIST, IPC_CHANNELS, IPC_API_VERSION } from '@shared/ipc/channels';
import { IPC_CONTRACTS } from '@shared/ipc/contracts';
import { ipcFailure, ipcSuccess } from '@shared/ipc/errors';

describe('IPC contracts', () => {
  it('registers exactly the allowlisted channels', () => {
    expect(IPC_API_VERSION).toBe(1);
    expect(IPC_CHANNEL_LIST).toEqual([
      IPC_CHANNELS.APP_GET_SYSTEM_STATUS,
      IPC_CHANNELS.SETTINGS_GET,
      IPC_CHANNELS.SETTINGS_SET,
      IPC_CHANNELS.BACKUP_CREATE,
      IPC_CHANNELS.BACKUP_RESTORE,
    ]);
    expect(Object.keys(IPC_CONTRACTS).sort()).toEqual([...IPC_CHANNEL_LIST].sort());
  });

  it('accepts valid settings:set payloads and rejects invalid values or extra keys', () => {
    const schema = IPC_CONTRACTS[IPC_CHANNELS.SETTINGS_SET].request;
    expect(schema.safeParse({ key: 'theme', value: 'dark' }).success).toBe(true);
    expect(schema.safeParse({ key: 'theme', value: 'neon' }).success).toBe(false);
    expect(schema.safeParse({ key: 'unknown', value: 'dark' }).success).toBe(false);
    expect(schema.safeParse({ key: 'theme', value: 'dark', extra: 1 }).success).toBe(false);
  });

  it('requires explicit confirmation for backup:restore', () => {
    const schema = IPC_CONTRACTS[IPC_CHANNELS.BACKUP_RESTORE].request;
    expect(schema.safeParse({ filePath: 'C:\\backups\\hayat.db', confirm: true }).success).toBe(true);
    expect(schema.safeParse({ filePath: 'C:\\backups\\hayat.db', confirm: false }).success).toBe(false);
    expect(schema.safeParse({ filePath: 'C:\\backups\\hayat.db' }).success).toBe(false);
  });

  it('wraps successes and typed failures', () => {
    expect(ipcSuccess({ value: 'light' })).toEqual({ ok: true, data: { value: 'light' } });
    expect(ipcFailure({ code: 'VALIDATION_ERROR', message: 'Invalid.' })).toEqual({
      ok: false,
      error: { code: 'VALIDATION_ERROR', message: 'Invalid.' },
    });
  });
});
