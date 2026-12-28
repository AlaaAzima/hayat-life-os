import { create } from 'zustand';
import type { AppSystemStatus, BackupCreateResponse } from '@shared/ipc/contracts';
import { getHayatApi } from '@/lib/ipc';

interface FoundationState {
  status: AppSystemStatus | null;
  theme: string | null;
  loading: boolean;
  busy: boolean;
  error: string | null;
  notice: string | null;
  lastBackup: BackupCreateResponse | null;
  load: () => Promise<void>;
  setTheme: (value: string) => Promise<void>;
  createBackup: (destinationPath: string) => Promise<void>;
  restoreBackup: (filePath: string) => Promise<void>;
  clearFeedback: () => void;
}

function formatError(error: { code: string; message: string }): string {
  return `${error.code}: ${error.message}`;
}

export const useFoundationStore = create<FoundationState>((set) => ({
  status: null,
  theme: null,
  loading: true,
  busy: false,
  error: null,
  notice: null,
  lastBackup: null,

  load: async () => {
    set({ loading: true, error: null, notice: null });
    try {
      const api = getHayatApi();
      const [statusResult, themeResult] = await Promise.all([
        api.getSystemStatus(),
        api.getSetting('theme'),
      ]);
      if (!statusResult.ok) {
        set({ loading: false, error: formatError(statusResult.error) });
        return;
      }
      if (!themeResult.ok) {
        set({ loading: false, error: formatError(themeResult.error) });
        return;
      }
      set({
        status: statusResult.data,
        theme: themeResult.data.value,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        error: error instanceof Error ? error.message : 'Unable to reach the application API.',
      });
    }
  },

  setTheme: async (value) => {
    set({ busy: true, error: null, notice: null });
    try {
      const result = await getHayatApi().setSetting('theme', value);
      if (!result.ok) {
        set({ busy: false, error: formatError(result.error) });
        return;
      }
      set({ busy: false, theme: result.data.value, notice: 'Theme preference saved.' });
    } catch (error) {
      set({
        busy: false,
        error: error instanceof Error ? error.message : 'Unable to save the theme preference.',
      });
    }
  },

  createBackup: async (destinationPath) => {
    set({ busy: true, error: null, notice: null });
    try {
      const result = await getHayatApi().createBackup(destinationPath.trim());
      if (!result.ok) {
        set({ busy: false, error: formatError(result.error) });
        return;
      }
      set({
        busy: false,
        lastBackup: result.data,
        notice: `Backup created (${result.data.sizeBytes} bytes).`,
      });
    } catch (error) {
      set({
        busy: false,
        error: error instanceof Error ? error.message : 'Unable to create the backup.',
      });
    }
  },

  restoreBackup: async (filePath) => {
    set({ busy: true, error: null, notice: null });
    try {
      const result = await getHayatApi().restoreBackup(filePath.trim(), true);
      if (!result.ok) {
        set({ busy: false, error: formatError(result.error) });
        return;
      }
      set({ busy: false, notice: 'Backup restored and verified.' });
      await getHayatApi().getSystemStatus().then((status) => {
        if (status.ok) {
          set({ status: status.data });
        }
      });
    } catch (error) {
      set({
        busy: false,
        error: error instanceof Error ? error.message : 'Unable to restore the backup.',
      });
    }
  },

  clearFeedback: () => set({ error: null, notice: null }),
}));
