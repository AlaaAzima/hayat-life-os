import * as React from 'react';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HayatApi } from '@shared/ipc/api';
import type {
  AiStateResponse,
  AnalyticsReport,
  FocusStateResponse,
  OverviewSummary,
  PlannerOverview,
} from '@shared/ipc/contracts';
import { App } from '@/App';
import { useHayatStore } from '@/hooks/useHayatStore';

const status = {
  appName: 'HAYAT' as const,
  appVersion: '0.1.0',
  electronVersion: '45.8.2',
  nodeVersion: '24.19.0',
  databasePath: 'C:\\data\\hayat.db',
  databaseSizeBytes: 4096,
  appliedMigrations: 4,
  integrity: 'ok' as const,
  integrityMessage: 'ok',
};

const emptyOverview: OverviewSummary = {
  todayDate: '2026-12-29',
  counts: {
    activeLifeAreas: 0,
    activeGoals: 0,
    delayedGoals: 0,
    activeProjects: 0,
    inboxTasks: 0,
    openTasks: 0,
    overdueTasks: 0,
    completedTasks: 0,
    todayAvailableMinutes: 480,
    todayPlannedMinutes: 0,
    todayFocusMinutes: 0,
    todayHabitsScheduled: 0,
    todayHabitsCompleted: 0,
  },
  lifeAreas: [],
  activeGoals: [],
  activeProjects: [],
  overdueTasks: [],
  upcomingTasks: [],
  todayTimeBlocks: [],
  todayHabits: [],
  activeFocusSession: null,
};

const emptyPlanner: PlannerOverview = {
  startDate: '2026-12-29',
  endDate: '2027-01-04',
  availabilityRules: [],
  calendarEvents: [],
  timeBlocks: [],
  conflicts: [],
  dayWorkloads: [],
  totalAvailableMinutes: 2400,
  totalPlannedMinutes: 0,
  isOverloaded: false,
};

const emptyFocus: FocusStateResponse = {
  currentSession: null,
  sessions: [],
  todayMinutes: 0,
  todaySessionCount: 0,
  todayInterruptionCount: 0,
};

const emptyAnalytics: AnalyticsReport = {
  startDate: '2026-12-16',
  endDate: '2026-12-29',
  lifeAreaId: null,
  dataQuality: {
    isSufficient: false,
    activeDaysCount: 0,
    totalRecordsCount: 0,
    warnings: ['No activity records exist in the selected range.'],
  },
  summary: {
    totalPlannedMinutes: 0,
    totalActualFocusMinutes: 0,
    totalTaskActualMinutes: 0,
    planAdherenceRate: 0,
    tasksCreatedCount: 0,
    tasksCompletedCount: 0,
    overdueTasksCount: 0,
    averageGoalProgress: 0,
    delayedGoalsCount: 0,
    averageProjectProgress: 0,
    delayedProjectsCount: 0,
    habitCompletionRate: 0,
    totalFocusSessions: 0,
    totalInterruptions: 0,
  },
  dailySeries: [],
  lifeAreaBreakdown: [],
  goalProgress: [],
  projectProgress: [],
  habitConsistency: [],
  overdueStats: {
    totalOverdue: 0,
    byPriority: { urgent: 0, high: 0, medium: 0, low: 0 },
    topOverdue: [],
  },
  monthlyReport: {
    monthLabel: '2026-12',
    completedTasks: 0,
    completedMilestones: 0,
    focusHours: 0,
    habitCheckIns: 0,
    topLifeAreaName: null,
    attentionNeededAreaName: null,
  },
};

const emptyAi: AiStateResponse = {
  config: {
    id: 'default',
    providerType: 'local_assistant',
    displayName: 'HAYAT Local Intelligence (Offline)',
    baseUrl: null,
    model: 'hayat-local-v1',
    hasApiKey: false,
    encryptionAvailable: true,
    allowExternalCalls: false,
    updatedAt: '2026-12-29T00:00:00.000Z',
  },
  mcpTools: [
    {
      name: 'get_life_overview',
      description: 'Retrieves life overview.',
      permissionTier: 'read',
    },
  ],
  conversations: [],
  activeConversationId: null,
  messages: [],
  actions: [],
  auditLogs: [],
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

    getPlannerOverview: vi.fn(async () => ({ ok: true as const, data: emptyPlanner })),
    setAvailabilityRule: vi.fn(),
    createCalendarEvent: vi.fn(),
    deleteCalendarEvent: vi.fn(),
    createTimeBlock: vi.fn(),
    updateTimeBlock: vi.fn(),
    deleteTimeBlock: vi.fn(),
    generatePlanProposal: vi.fn(),
    applyPlanProposal: vi.fn(),

    getFocusState: vi.fn(async () => ({ ok: true as const, data: emptyFocus })),
    startFocusSession: vi.fn(),
    pauseFocusSession: vi.fn(),
    resumeFocusSession: vi.fn(),
    stopFocusSession: vi.fn(),
    logFocusInterruption: vi.fn(),

    listHabits: vi.fn(async () => ({
      ok: true as const,
      data: { date: '2026-12-29', habits: [], routines: [] },
    })),
    createHabit: vi.fn(),
    updateHabit: vi.fn(),
    logHabit: vi.fn(),
    createRoutine: vi.fn(),
    updateRoutine: vi.fn(),
    deleteRoutine: vi.fn(),

    getAnalyticsReport: vi.fn(async () => ({ ok: true as const, data: emptyAnalytics })),

    getAiState: vi.fn(async () => ({ ok: true as const, data: emptyAi })),
    updateAiConfig: vi.fn(),
    createAiConversation: vi.fn(),
    sendAiMessage: vi.fn(),
    approveAiAction: vi.fn(),
    rejectAiAction: vi.fn(),
    ...overrides,
  };
}

describe('HAYAT App Shell & P1/P2 UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    document.documentElement.classList.remove('dark');
    useHayatStore.setState({
      activeSection: 'command',
      sidebarCollapsed: false,
      taskView: 'inbox',
      taskSearch: '',
      plannerStartDate: '2026-12-29',
      plannerDays: 7,
      analyticsStartDate: '2026-12-16',
      analyticsEndDate: '2026-12-29',
      analyticsLifeAreaId: '',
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
      allTasks: [],
      tags: [],
      planner: null,
      planProposal: null,
      focus: null,
      habits: [],
      routines: [],
      includeArchivedHabits: false,
      analytics: null,
      ai: null,
      activeAiConversationId: null,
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

  it('supports header quick capture and P2 Planner/Habits/Focus navigation', async () => {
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

    const nav = within(screen.getByRole('navigation'));
    fireEvent.click(nav.getByRole('button', { name: 'Planner' }));
    expect(screen.getByRole('heading', { name: 'Daily & Weekly Planner' })).toBeInTheDocument();

    fireEvent.click(nav.getByRole('button', { name: 'Habits & Routines' }));
    expect(screen.getByRole('heading', { name: 'Habits & Routines' })).toBeInTheDocument();

    fireEvent.click(nav.getByRole('button', { name: 'Focus & Execution' }));
    expect(screen.getByRole('heading', { name: 'Focus & Execution' })).toBeInTheDocument();

    fireEvent.click(nav.getByRole('button', { name: 'Analytics & Insights' }));
    expect(screen.getByRole('heading', { name: 'Analytics & Insights' })).toBeInTheDocument();
    expect(screen.getByText(/Data Sufficiency Notice/)).toBeInTheDocument();

    fireEvent.click(nav.getByRole('button', { name: 'AI Life Assistant' }));
    expect(screen.getByRole('heading', { name: 'AI Life Assistant & MCP' })).toBeInTheDocument();
    expect(screen.getByText('get_life_overview')).toBeInTheDocument();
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
