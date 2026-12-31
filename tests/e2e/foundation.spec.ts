import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { _electron as electron, expect, test } from '@playwright/test';

const npmCmd = join(process.env.SystemRoot ?? 'C:\\Windows', 'System32', 'cmd.exe');

test.describe('HAYAT foundation, P1 & P2 E2E', () => {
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

  test('verifies preload isolation, P1/P2 workflows, and settings/backup restore', async () => {
    const launchEnv: Record<string, string | undefined> = {
      ...process.env,
      HAYAT_USER_DATA_DIR: userDataDir,
    };
    delete launchEnv.ELECTRON_RUN_AS_NODE;
    const app = await electron.launch({
      args: [process.cwd()],
      env: launchEnv as Record<string, string>,
    });

    const consoleErrors: string[] = [];
    try {
      const page = await app.firstWindow();
      page.on('console', (message) => {
        if (message.type() === 'error') {
          consoleErrors.push(message.text());
        }
      });

      await expect(page.getByRole('heading', { name: 'Command Center' })).toBeVisible();

      const preload = await page.evaluate(() => {
        const globalRef = globalThis as unknown as Record<string, unknown>;
        const api = globalRef.hayatApi as Record<string, unknown> | undefined;
        return {
          ipcRendererExposed: 'ipcRenderer' in globalRef,
          requireExposed: 'require' in globalRef,
          hasCreateLifeArea: typeof api?.createLifeArea === 'function',
          hasCreateTimeBlock: typeof api?.createTimeBlock === 'function',
          hasStartFocusSession: typeof api?.startFocusSession === 'function',
          hasCreateHabit: typeof api?.createHabit === 'function',
        };
      });
      expect(preload.ipcRendererExposed).toBe(false);
      expect(preload.requireExposed).toBe(false);
      expect(preload.hasCreateLifeArea).toBe(true);
      expect(preload.hasCreateTimeBlock).toBe(true);
      expect(preload.hasStartFocusSession).toBe(true);
      expect(preload.hasCreateHabit).toBe(true);

      const nav = page.getByRole('navigation');

      // P1 flow: Life Area -> Goal + Milestone -> Project -> Task
      await nav.getByRole('button', { name: 'My Life' }).click();
      await page.getByLabel('Name').fill('Career');
      await page.getByRole('button', { name: 'Create life area' }).click();
      await expect(page.getByText('Life area created.')).toBeVisible();

      await nav.getByRole('button', { name: 'Goals & Projects' }).click();
      await page.getByLabel('Goal Title').fill('Ship HAYAT MVP');
      await page.getByRole('button', { name: 'Create goal' }).click();
      await expect(page.getByText('Goal created.')).toBeVisible();

      await page.getByLabel('New milestone for Ship HAYAT MVP').fill('Complete P2');
      await page.getByRole('button', { name: 'Add', exact: true }).click();
      await expect(page.getByText('Milestone added.')).toBeVisible();
      await page.getByRole('button', { name: 'Complete P2', exact: true }).click();
      await expect(page.getByText('Milestone updated.')).toBeVisible();

      await page.getByRole('button', { name: /^Projects/ }).click();
      await page.getByLabel('Project Title').fill('HAYAT Desktop');
      await page.getByLabel('Ship HAYAT MVP').check();
      await page.getByRole('button', { name: 'Create project' }).click();
      await expect(page.getByText('Project created.')).toBeVisible();

      await nav.getByRole('button', { name: 'Tasks & Inbox' }).click();
      await page.getByLabel('Title').fill('Verify P2 E2E');
      await page.getByLabel('Destination').selectOption('pending');
      await page.getByLabel('Project').selectOption({ label: 'HAYAT Desktop' });
      await page.getByRole('button', { name: 'Add task' }).click();
      await expect(page.getByText('Task saved.')).toBeVisible();

      // P2 flow: Planner -> Habits -> Focus
      await nav.getByRole('button', { name: 'Planner' }).click();
      await page.getByLabel('Link Task (optional)').selectOption({ label: 'Verify P2 E2E' });
      await page.getByRole('button', { name: 'Add time block' }).click();
      await expect(page.getByText('Time block scheduled.')).toBeVisible();

      await nav.getByRole('button', { name: 'Habits & Routines' }).click();
      await page.getByLabel('Habit Name').fill('Daily Review');
      await page.getByRole('button', { name: 'Create habit' }).click();
      await expect(page.getByText('Habit created.')).toBeVisible();
      await page.getByRole('button', { name: 'Complete Today' }).click();
      await expect(page.getByText('Habit logged.')).toBeVisible();

      await nav.getByRole('button', { name: 'Focus & Execution' }).click();
      await page.getByRole('button', { name: 'Start focus session' }).click();
      await expect(page.getByText('Focus session started.')).toBeVisible();
      await page.getByRole('button', { name: 'Complete', exact: true }).click();
      await expect(page.getByText('Focus session recorded.')).toBeVisible();

      // P3 flow: Analytics & Insights from real SQLite data
      await nav.getByRole('button', { name: 'Analytics & Insights' }).click();
      await expect(page.getByRole('heading', { name: 'Analytics & Insights' })).toBeVisible();
      await expect(page.getByText(/Monthly Growth Report/)).toBeVisible();
      await expect(page.getByText(/Data Sufficiency Notice/)).toBeVisible();

      // P4 flow: AI Assistant + MCP approval workflow + audit log
      await nav.getByRole('button', { name: 'AI Life Assistant' }).click();
      await expect(page.getByRole('heading', { name: 'AI Life Assistant & MCP' })).toBeVisible();
      await page.getByLabel('Ask HAYAT AI Assistant').fill('Create task: E2E AI Task');
      await page.getByRole('button', { name: 'Send' }).click();
      await expect(page.getByText('Create task "E2E AI Task" in Smart Inbox')).toBeVisible();
      await page.getByRole('button', { name: 'Approve & Execute' }).click();
      await expect(page.getByText('Approved AI action executed and logged.')).toBeVisible();
      await expect(page.getByText('mcp.create_task.executed')).toBeVisible();

      // Wellbeing, Journal, Guide, and Language switching
      await nav.getByRole('button', { name: 'Digital Wellbeing' }).click();
      await page.getByLabel('Application Name').fill('Instagram');
      await page.getByRole('button', { name: 'Log screen time' }).click();
      await expect(page.getByText('Screen time logged.')).toBeVisible();

      await nav.getByRole('button', { name: 'Journal & Reflection' }).click();
      await page.getByLabel('Journal Content').fill('E2E daily check-in');
      await page.getByRole('button', { name: 'Save journal entry' }).click();
      await expect(page.getByText('Journal entry saved.')).toBeVisible();

      await nav.getByRole('button', { name: 'How to Use HAYAT' }).click();
      await expect(
        page.getByRole('heading', { name: 'How to Use HAYAT (Complete Guide)' }),
      ).toBeVisible();

      await page.getByRole('button', { name: 'Switch language' }).click();
      await expect(page.getByRole('heading', { name: 'إزاي تستخدم التطبيق كاملاً' })).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
      await page.getByRole('button', { name: 'Switch language' }).click();
      await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');

      // Settings: verify intact DB (5 migrations), theme persistence, and backup/restore
      await nav.getByRole('button', { name: 'Settings' }).click();
      await expect(page.getByText('HAYAT 0.1.0')).toBeVisible();
      await expect(page.getByText('ok', { exact: true })).toBeVisible();
      await expect(page.getByText('5', { exact: true })).toBeVisible();

      await page.getByRole('button', { name: 'dark', exact: true }).click();
      await expect(page.getByText('Theme preference saved.')).toBeVisible();

      const backupPath = join(userDataDir, 'p2-backup.db');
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
      await expect(page.locator('html')).toHaveClass(/dark/);

      expect(consoleErrors).toEqual([]);
    } finally {
      await app.close();
    }
  });
});
