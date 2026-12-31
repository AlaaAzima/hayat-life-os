import { describe, expect, it } from 'vitest';
import { IPC_API_VERSION, IPC_CHANNEL_LIST, IPC_CHANNELS } from '@shared/ipc/channels';
import { IPC_CONTRACTS } from '@shared/ipc/contracts';
import { ipcFailure, ipcSuccess } from '@shared/ipc/errors';

describe('IPC contracts', () => {
  it('registers every allowlisted channel with a matching contract', () => {
    expect(IPC_API_VERSION).toBe(1);
    expect(IPC_CHANNEL_LIST.length).toBe(Object.keys(IPC_CONTRACTS).length);
    expect(Object.keys(IPC_CONTRACTS).sort()).toEqual([...IPC_CHANNEL_LIST].sort());
  });

  it('accepts valid settings:set payloads and rejects invalid values or extra keys', () => {
    const schema = IPC_CONTRACTS[IPC_CHANNELS.SETTINGS_SET].request;
    expect(schema.safeParse({ key: 'theme', value: 'dark' }).success).toBe(true);
    expect(schema.safeParse({ key: 'language', value: 'ar' }).success).toBe(true);
    expect(schema.safeParse({ key: 'sound', value: 'off' }).success).toBe(true);
    expect(schema.safeParse({ key: 'sound', value: 'loud' }).success).toBe(false);
    expect(schema.safeParse({ key: 'language', value: 'fr' }).success).toBe(false);
    expect(schema.safeParse({ key: 'theme', value: 'neon' }).success).toBe(false);
    expect(schema.safeParse({ key: 'unknown', value: 'dark' }).success).toBe(false);
    expect(schema.safeParse({ key: 'theme', value: 'dark', extra: 1 }).success).toBe(false);
  });

  it('requires explicit confirmation for backup:restore', () => {
    const schema = IPC_CONTRACTS[IPC_CHANNELS.BACKUP_RESTORE].request;
    expect(schema.safeParse({ filePath: 'C:\\backups\\hayat.db', confirm: true }).success).toBe(
      true,
    );
    expect(schema.safeParse({ filePath: 'C:\\backups\\hayat.db', confirm: false }).success).toBe(
      false,
    );
    expect(schema.safeParse({ filePath: 'C:\\backups\\hayat.db' }).success).toBe(false);
  });

  it('validates P1 domain request schemas strictly', () => {
    expect(
      IPC_CONTRACTS[IPC_CHANNELS.LIFE_CREATE_AREA].request.safeParse({
        name: 'Career',
        importanceWeight: 2,
      }).success,
    ).toBe(true);
    expect(
      IPC_CONTRACTS[IPC_CHANNELS.LIFE_CREATE_AREA].request.safeParse({
        name: '   ',
      }).success,
    ).toBe(false);

    expect(
      IPC_CONTRACTS[IPC_CHANNELS.GOALS_CREATE].request.safeParse({
        lifeAreaId: 'area-1',
        title: 'Launch HAYAT',
        targetDate: '2026/12/31',
      }).success,
    ).toBe(false);

    expect(
      IPC_CONTRACTS[IPC_CHANNELS.TASKS_POSTPONE].request.safeParse({
        id: 'task-1',
        newDueDate: '2027-01-05',
        reason: '',
      }).success,
    ).toBe(false);
  });

  it('wraps successes and typed failures', () => {
    expect(ipcSuccess({ value: 'light' })).toEqual({ ok: true, data: { value: 'light' } });
    expect(ipcFailure({ code: 'VALIDATION_ERROR', message: 'Invalid.' })).toEqual({
      ok: false,
      error: { code: 'VALIDATION_ERROR', message: 'Invalid.' },
    });
  });
});
