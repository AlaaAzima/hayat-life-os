import {
  LanguageSchema,
  SoundSchema,
  ThemeSchema,
  type SettingKey,
  type SettingsGetResponse,
  type SettingsSetResponse,
} from '@shared/ipc/contracts';
import { AppError } from '../db/errors';
import type { SettingsRepository } from '../repositories/settings.repository';

export const DEFAULT_THEME = 'system';
export const DEFAULT_LANGUAGE = 'en';
export const DEFAULT_SOUND = 'on';

export class SettingsService {
  constructor(private readonly settingsRepository: SettingsRepository) {}

  initializeDefaults(): void {
    const now = new Date().toISOString();
    if (this.settingsRepository.get('theme') === undefined) {
      this.settingsRepository.upsert('theme', DEFAULT_THEME, now);
    }
    if (this.settingsRepository.get('language') === undefined) {
      this.settingsRepository.upsert('language', DEFAULT_LANGUAGE, now);
    }
    if (this.settingsRepository.get('sound') === undefined) {
      this.settingsRepository.upsert('sound', DEFAULT_SOUND, now);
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
      case 'language': {
        const parsed = LanguageSchema.safeParse(rawValue);
        if (!parsed.success) {
          throw new AppError('VALIDATION_ERROR', 'Invalid language value.');
        }
        this.settingsRepository.upsert(key, parsed.data, new Date().toISOString());
        return { key, value: parsed.data };
      }
      case 'sound': {
        const parsed = SoundSchema.safeParse(rawValue);
        if (!parsed.success) {
          throw new AppError('VALIDATION_ERROR', 'Invalid sound preference value.');
        }
        this.settingsRepository.upsert(key, parsed.data, new Date().toISOString());
        return { key, value: parsed.data };
      }
      default:
        throw new AppError('VALIDATION_ERROR', 'Unsupported setting key.');
    }
  }
}
