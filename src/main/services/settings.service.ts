import {
  ThemeSchema,
  type SettingKey,
  type SettingsGetResponse,
  type SettingsSetResponse,
} from '@shared/ipc/contracts';
import { AppError } from '../db/errors';
import type { SettingsRepository } from '../repositories/settings.repository';

export const DEFAULT_THEME = 'system';

export class SettingsService {
  constructor(private readonly settingsRepository: SettingsRepository) {}

  initializeDefaults(): void {
    if (this.settingsRepository.get('theme') === undefined) {
      this.settingsRepository.upsert('theme', DEFAULT_THEME, new Date().toISOString());
    }
  }

  get(key: SettingKey): SettingsGetResponse {
    const value = this.settingsRepository.get(key);
    if (value === undefined) {
      throw new AppError('NOT_FOUND', `Setting '${key}' is not configured.`);
    }
    return { value };
  }

  set(key: SettingKey, rawValue: string): SettingsSetResponse {
    switch (key) {
      case 'theme': {
        const parsed = ThemeSchema.safeParse(rawValue);
        if (!parsed.success) {
          throw new AppError('VALIDATION_ERROR', 'Invalid theme value.');
        }
        this.settingsRepository.upsert(key, parsed.data, new Date().toISOString());
        return { key, value: parsed.data };
      }
      default:
        throw new AppError('VALIDATION_ERROR', 'Unsupported setting key.');
    }
  }
}
