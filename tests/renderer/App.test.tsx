import * as React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HayatApi } from '@shared/ipc/api';
import type { OverviewSummary } from '@shared/ipc/contracts';
import { App } from '@/App';
import { useHayatStore } from '@/hooks/useHayatStore';

const status = {
  appName: 'HAYAT' as const,
  appVersion: '0.1.0',
  electronVersion: '45.8.2',
  nodeVersion: '24.19.0',
  databasePath: 'C:\\data\\hayat.db',
  databaseSizeBytes: 4096,
  appliedMigrations: 2,
  integrity: 'ok' as const,
  integrityMessage: 'ok',
};

const emptyOverview: OverviewSummary = {
  counts: {
    activeLifeAreas: 0,
    activeGoals: 0,
    delayedGoals: 0,
    activeProjects: 0,
    inboxTasks: 0,
    openTasks: 0,
    overdueTasks: 0,
    completedTasks: 0,
  },
  lifeAreas: [],
  activeGoals: [],
  activeProjects: [],
  overdueTasks: [],
  upcomingTasks: [],
};

function createMockApi(overrides: Partial<HayatApi> = {}): HayatApi {
  return {
    version: 1,
    getSystemStatus: vi.fn(async () => ({ ok: true as const, data: status })),
    getSetting: vi.fn(async () => ({ ok: true as const, data: { value: 'system' } })),
    setSetting: vi.fn(async () => ({
      ok: true as const,
      data: { key: 'theme' as const, value: 'dark' as const },
    })),
    createBackup: vi.fn(async () => ({
      ok: false as const,
      error: { code: 'VALIDATION_ERROR' as const, message: 'Invalid IPC request payload.' },
    })),
    restoreBackup: vi.fn(async () => ({
      ok: true as const,
      data: { restoredAt: '2026-12-29T00:00:00.000Z', integrity: 'ok' as const },
    })),

    getOverview: vi.fn(async () => ({ ok: true as const, data: emptyOverview })),
    listLifeAreas: vi.fn(async () => ({ ok: true as const, data: { areas: [] } })),
    createLifeArea: vi.fn(async () => ({
      ok: true as const,
      data: {
        id: 'area-1',
        name: 'Career',
        description: '',
        icon: null,
        importanceWeight: 1,
        status: 'active' as const,
        createdAt: '2026-12-29T00:00:00.000Z',
        updatedAt: '2026-12-29T00:00:00.000Z',
      },
    })),
    updateLifeArea: vi.fn(),
    listLifeVisions: vi.fn(async () => ({ ok: true as const, data: { visions: [] } })),
    createLifeVision: vi.fn(),
    updateLifeVision: vi.fn(),
    deleteLifeVision: vi.fn(),

    listGoals: vi.fn(async () => ({ ok: true as const, data: { goals: [] } })),
    createGoal: vi.fn(),
    updateGoal: vi.fn(),
    createGoalMilestone: vi.fn(),
    updateGoalMilestone: vi.fn(),
    deleteGoalMilestone: vi.fn(),

    listProjects: vi.fn(async () => ({ ok: true as const, data: { projects: [] } })),
    createProject: vi.fn(),
    updateProject: vi.fn(),
    createProjectMilestone: vi.fn(),
    updateProjectMilestone: vi.fn(),
    deleteProjectMilestone: vi.fn(),

    listTasks: vi.fn(async () => ({ ok: true as const, data: { tasks: [], tags: [] } })),
    createTask: vi.fn(async (input) => ({
      ok: true as const,
      data: {
        id: 'task-1',
        projectId: null,
        projectTitle: null,
        lifeAreaId: null,
        lifeAreaName: null,
        title: input.title,
        description: '',
        priority: 'medium' as const,
        status: 'inbox' as const,
        dueDate: null,
        originalDueDate: null,
        estimatedMinutes: null,
        actualMinutes: 0,
        completedAt: null,
        isOverdue: false,
        tags: [],
        dependsOn: [],
        history: [],
        createdAt: '2026-12-29T00:00:00.000Z',
        updatedAt: '2026-12-29T00:00:00.000Z',
      },
    })),
    updateTask: vi.fn(),
    postponeTask: vi.fn(),
    addTaskDependency: vi.fn(),
    removeTaskDependency: vi.fn(),
    deleteTask: vi.fn(),
    ...overrides,
  };
}

describe('HAYAT App Shell & P1 UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.documentElement.classList.remove('dark');
    useHayatStore.setState({
      activeSection: 'command',
      sidebarCollapsed: false,
      taskView: 'inbox',
      taskSearch: '',
      loading: true,
      busy: false,
      error: null,
      notice: null,
      status: null,
      theme: null,
      lastBackup: null,
      overview: null,
      lifeAreas: [],
      includeArchivedAreas: false,
      lifeVisions: [],
      goals: [],
      includeArchivedGoals: false,
      projects: [],
      includeArchivedProjects: false,
      tasks: [],
      tags: [],
    });
    Object.defineProperty(window, 'hayatApi', {
      configurable: true,
      value: createMockApi(),
    });
  });

  it('renders Command Center and navigates to Settings for status and theme persistence', async () => {
    const mockApi = createMockApi();
    Object.defineProperty(window, 'hayatApi', { configurable: true, value: mockApi });

    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Command Center' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    await waitFor(() => {
      expect(screen.getByText('HAYAT 0.1.0')).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'dark' }));
    await waitFor(() => {
      expect(mockApi.setSetting).toHaveBeenCalledWith('theme', 'dark');
    });
    expect(screen.getByText('Theme preference saved.')).toBeInTheDocument();
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('shows structured IPC errors in Settings', async () => {
    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Command Center' })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.change(screen.getByLabelText('Backup destination path'), {
      target: { value: 'C:\\backups\\hayat.db' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Create backup' }));

    await waitFor(() => {
      expect(
        screen.getByText('VALIDATION_ERROR: Invalid IPC request payload.'),
      ).toBeInTheDocument();
    });
  });

  it('supports header quick capture into Smart Inbox and My Life area creation', async () => {
    const mockApi = createMockApi();
    Object.defineProperty(window, 'hayatApi', { configurable: true, value: mockApi });

    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Command Center' })).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Quick capture to Smart Inbox'), {
      target: { value: 'Review SRS goals' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Capture' }));

    await waitFor(() => {
      expect(mockApi.createTask).toHaveBeenCalledWith({
        title: 'Review SRS goals',
        status: 'inbox',
      });
    });

    fireEvent.click(screen.getByRole('button', { name: 'My Life' }));
    fireEvent.change(screen.getByLabelText('Name'), { target: { value: 'Career' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create life area' }));

    await waitFor(() => {
      expect(mockApi.createLifeArea).toHaveBeenCalledWith({
        name: 'Career',
        description: '',
        icon: null,
        importanceWeight: 1,
      });
    });
  });

  it('applies OS dark mode when theme is system and syncs theme on restore', async () => {
    let listener: ((event: MediaQueryListEvent) => void) | undefined;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: true,
        media: query,
        onchange: null,
        addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
          listener = cb;
        },
        removeEventListener: () => {
          listener = undefined;
        },
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });

    const getSettingMock = vi
      .fn<HayatApi['getSetting']>()
      .mockResolvedValueOnce({ ok: true, data: { value: 'system' } })
      .mockResolvedValueOnce({ ok: true, data: { value: 'light' } });
    Object.defineProperty(window, 'hayatApi', {
      configurable: true,
      value: createMockApi({ getSetting: getSettingMock }),
    });

    render(<App />);
    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Command Center' })).toBeInTheDocument();
    });
    expect(document.documentElement.classList.contains('dark')).toBe(true);

    listener?.({ matches: false } as MediaQueryListEvent);
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: 'Settings' }));
    fireEvent.change(screen.getByLabelText('Backup file path to restore'), {
      target: { value: 'C:\\backups\\hayat.db' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Restore backup' }));
    fireEvent.click(screen.getByRole('button', { name: 'Restore and verify' }));

    await waitFor(() => {
      expect(screen.getByText('Backup restored and verified.')).toBeInTheDocument();
    });
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });
});
