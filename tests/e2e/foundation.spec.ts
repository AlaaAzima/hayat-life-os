import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { _electron as electron, expect, test } from '@playwright/test';

const npmCmd = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'cmd.exe');

test.describe('HAYAT foundation E2E', () => {
  let userDataDir: string;

  test.beforeAll(() => {
    execFileSync(npmCmd, ['/c', 'npm.cmd', 'run', 'build'], {
      cwd: process.cwd(),
      stdio: 'inherit',
    });
  });

  test.beforeEach(() => {
    userDataDir = mkdtempSync(join(tmpdir(), 'hayat-e2e-'));
  });

  test.afterEach(() => {
    rmSync(userDataDir, { recursive: true, force: true });
  });

  test('loads the app with intact DB, persists theme, and performs real backup and restore', async () => {
    const app = await electron.launch({
      args: [join(process.cwd(), 'out/main/index.js')],
      env: { ...process.env, HAYAT_USER_DATA_DIR: userDataDir },
    });

    const consoleErrors: string[] = [];
    try {
      const page = await app.firstWindow();
      page.on('console', (message) => {
        if (message.type() === 'error') {
          consoleErrors.push(message.text());
        }
      });

      await expect(page.getByText('HAYAT 0.1.0')).toBeVisible();
      await expect(page.getByText('ok', { exact: true })).toBeVisible();
      await expect(page.getByText('1', { exact: true })).toBeVisible();

      const preload = await page.evaluate(() => {
        const globalRef = globalThis as unknown as Record<string, unknown>;
        const api = globalRef.hayatApi as Record<string, unknown> | undefined;
        return {
          ipcRendererExposed: 'ipcRenderer' in globalRef,
          requireExposed: 'require' in globalRef,
          apiKeys: api ? Object.keys(api) : [],
        };
      });
      expect(preload.ipcRendererExposed).toBe(false);
      expect(preload.requireExposed).toBe(false);
      expect(preload.apiKeys.sort()).toEqual([
        'createBackup',
        'getSetting',
        'getSystemStatus',
        'restoreBackup',
        'setSetting',
        'version',
      ]);

      await page.getByRole('button', { name: 'dark', exact: true }).click();
      await expect(page.getByText('Theme preference saved.')).toBeVisible();

      const backupPath = join(userDataDir, 'foundation-backup.db');
      await page.getByLabel('Backup destination path').fill(backupPath);
      await page.getByRole('button', { name: 'Create backup' }).click();
      await expect(page.getByText(/Backup created/)).toBeVisible();
      expect(existsSync(backupPath)).toBe(true);

      await page.getByRole('button', { name: 'light', exact: true }).click();
      await expect(page.getByText('Theme preference saved.')).toBeVisible();

      await page.getByLabel('Backup file path to restore').fill(backupPath);
      await page.getByRole('button', { name: 'Restore backup' }).click();
      await page.getByRole('button', { name: 'Restore and verify' }).click();
      await expect(page.getByText('Backup restored and verified.')).toBeVisible();

      const themeResult = await page.evaluate(async () => {
        const globalRef = globalThis as unknown as {
          hayatApi: { getSetting: (key: string) => Promise<{ ok: boolean; data?: { value: string } }> };
        };
        return globalRef.hayatApi.getSetting('theme');
      });
      expect(themeResult.ok).toBe(true);
      expect(themeResult.data?.value).toBe('dark');

      expect(consoleErrors).toEqual([]);
    } finally {
      await app.close();
    }
  });
});
