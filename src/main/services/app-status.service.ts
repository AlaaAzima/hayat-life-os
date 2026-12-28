import type { AppSystemStatus } from '@shared/ipc/contracts';
import type { SystemStatusRepository } from '../repositories/system-status.repository';

export interface AppRuntimeInfo {
  readonly appVersion: string;
  readonly electronVersion: string;
  readonly nodeVersion: string;
  readonly databasePath: string;
}

export class AppStatusService {
  constructor(
    private readonly info: AppRuntimeInfo,
    private readonly statusRepository: SystemStatusRepository,
  ) {}

  getSystemStatus(): AppSystemStatus {
    const stats = this.statusRepository.getStats();
    return {
      appName: 'HAYAT',
      appVersion: this.info.appVersion,
      electronVersion: this.info.electronVersion,
      nodeVersion: this.info.nodeVersion,
      databasePath: this.info.databasePath,
      databaseSizeBytes: stats.sizeBytes,
      appliedMigrations: stats.appliedMigrations,
      integrity: stats.integrity,
      integrityMessage: stats.integrityMessage,
    };
  }
}
