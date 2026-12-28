import { eq } from 'drizzle-orm';
import type { SettingKey } from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { mapDbError } from '../db/errors';
import { withTransaction } from './base';
import { appSettings } from '../schema/index';

export class SettingsRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  get(key: SettingKey): string | undefined {
    try {
      const row = this.handle.db
        .select({ value: appSettings.value })
        .from(appSettings)
        .where(eq(appSettings.key, key))
        .get();
      return row?.value;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  getAll(): ReadonlyArray<{ key: string; value: string }> {
    try {
      return this.handle.db.select().from(appSettings).all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  upsert(key: SettingKey, value: string, updatedAt: string): void {
    try {
      withTransaction(this.handle, () => {
        this.handle.db
          .insert(appSettings)
          .values({ key, value, updatedAt })
          .onConflictDoUpdate({
            target: appSettings.key,
            set: { value, updatedAt },
          })
          .run();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }
}
