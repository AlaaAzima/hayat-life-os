import { z } from 'zod';
import { IPC_CHANNELS } from './channels';

export const ThemeSchema = z.enum(['light', 'dark', 'system']);
export type Theme = z.infer<typeof ThemeSchema>;

export const SettingKeySchema = z.enum(['theme']);
export type SettingKey = z.infer<typeof SettingKeySchema>;

export const EmptyRequestSchema = z.object({}).strict();

export const AppSystemStatusSchema = z.object({
  appName: z.literal('HAYAT'),
  appVersion: z.string(),
  electronVersion: z.string(),
  nodeVersion: z.string(),
  databasePath: z.string(),
  databaseSizeBytes: z.number().int().nonnegative(),
  appliedMigrations: z.number().int().nonnegative(),
  integrity: z.enum(['ok', 'error']),
  integrityMessage: z.string(),
});
export type AppSystemStatus = z.infer<typeof AppSystemStatusSchema>;

export const SettingsGetRequestSchema = z.object({ key: SettingKeySchema }).strict();
export const SettingsGetResponseSchema = z.object({ value: z.string() });
export type SettingsGetResponse = z.infer<typeof SettingsGetResponseSchema>;

export const SettingsSetRequestSchema = z
  .object({ key: SettingKeySchema, value: ThemeSchema })
  .strict();
export const SettingsSetResponseSchema = z.object({
  key: SettingKeySchema,
  value: ThemeSchema,
});
export type SettingsSetResponse = z.infer<typeof SettingsSetResponseSchema>;

export const BackupCreateRequestSchema = z.object({ destinationPath: z.string().min(1) }).strict();
export const BackupCreateResponseSchema = z.object({
  filePath: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  createdAt: z.string(),
});
export type BackupCreateResponse = z.infer<typeof BackupCreateResponseSchema>;

export const BackupRestoreRequestSchema = z
  .object({ filePath: z.string().min(1), confirm: z.literal(true) })
  .strict();
export const BackupRestoreResponseSchema = z.object({
  restoredAt: z.string(),
  integrity: z.literal('ok'),
});
export type BackupRestoreResponse = z.infer<typeof BackupRestoreResponseSchema>;

export const IPC_CONTRACTS = {
  [IPC_CHANNELS.APP_GET_SYSTEM_STATUS]: {
    request: EmptyRequestSchema,
    response: AppSystemStatusSchema,
  },
  [IPC_CHANNELS.SETTINGS_GET]: {
    request: SettingsGetRequestSchema,
    response: SettingsGetResponseSchema,
  },
  [IPC_CHANNELS.SETTINGS_SET]: {
    request: SettingsSetRequestSchema,
    response: SettingsSetResponseSchema,
  },
  [IPC_CHANNELS.BACKUP_CREATE]: {
    request: BackupCreateRequestSchema,
    response: BackupCreateResponseSchema,
  },
  [IPC_CHANNELS.BACKUP_RESTORE]: {
    request: BackupRestoreRequestSchema,
    response: BackupRestoreResponseSchema,
  },
} as const;

export type IpcContracts = typeof IPC_CONTRACTS;
export type IpcRequest<C extends keyof IpcContracts> = z.infer<IpcContracts[C]['request']>;
export type IpcResponse<C extends keyof IpcContracts> = z.infer<IpcContracts[C]['response']>;
