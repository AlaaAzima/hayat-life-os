import { create } from 'zustand';
import {
  ThemeSchema,
  type AiStateResponse,
  type AnalyticsReport,
  type AppSystemStatus,
  type BackupCreateResponse,
  type FocusStateResponse,
  type GoalDetail,
  type HabitDetail,
  type IpcRequest,
  type LifeAreaSummary,
  type LifeVision,
  type OverviewSummary,
  type PlannerOverview,
  type PlannerProposal,
  type ProjectDetail,
  type RoutineDetail,
  type TaskDetail,
  type TaskTag,
  type TaskViewFilter,
  type Theme,
} from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { getHayatApi } from '@/lib/ipc';

export type NavSection =
  | 'command'
  | 'life'
  | 'goals'
  | 'planner'
  | 'tasks'
  | 'habits'
  | 'focus'
  | 'analytics'
  | 'ai'
  | 'settings';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysIso(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

interface HayatState {
  activeSection: NavSection;
  sidebarCollapsed: boolean;
  taskView: TaskViewFilter;
  taskSearch: string;
  plannerStartDate: string;
  plannerDays: number;
  analyticsStartDate: string;
  analyticsEndDate: string;
  analyticsLifeAreaId: string;
  loading: boolean;
  busy: boolean;
  error: string | null;
  notice: string | null;

  status: AppSystemStatus | null;
  theme: Theme | null;
  lastBackup: BackupCreateResponse | null;

  overview: OverviewSummary | null;
  lifeAreas: LifeAreaSummary[];
  includeArchivedAreas: boolean;
  lifeVisions: LifeVision[];
  goals: GoalDetail[];
  includeArchivedGoals: boolean;
  projects: ProjectDetail[];
  includeArchivedProjects: boolean;
  tasks: TaskDetail[];
  allTasks: TaskDetail[];
  tags: TaskTag[];

  planner: PlannerOverview | null;
  planProposal: PlannerProposal | null;
  focus: FocusStateResponse | null;
  habits: HabitDetail[];
  routines: RoutineDetail[];
  includeArchivedHabits: boolean;
  analytics: AnalyticsReport | null;
  ai: AiStateResponse | null;
  activeAiConversationId: string | null;

  setActiveSection: (section: NavSection) => void;
  toggleSidebar: () => void;
  setTaskView: (view: TaskViewFilter) => void;
  setTaskSearch: (search: string) => void;
  setPlannerWindow: (startDate: string, days: number) => Promise<void>;
  setAnalyticsFilters: (startDate: string, endDate: string, lifeAreaId: string) => Promise<void>;
  selectAiConversation: (conversationId: string) => Promise<void>;
  setIncludeArchivedAreas: (value: boolean) => Promise<void>;
  setIncludeArchivedGoals: (value: boolean) => Promise<void>;
  setIncludeArchivedProjects: (value: boolean) => Promise<void>;
  setIncludeArchivedHabits: (value: boolean) => Promise<void>;
  clearFeedback: () => void;
  clearPlanProposal: () => void;

  loadAll: () => Promise<void>;
  refreshWorkspaceData: () => Promise<void>;

  setTheme: (value: Theme) => Promise<void>;
  createBackup: (destinationPath: string) => Promise<void>;
  restoreBackup: (filePath: string) => Promise<void>;

  createLifeArea: (input: IpcRequest<typeof IPC_CHANNELS.LIFE_CREATE_AREA>) => Promise<boolean>;
  updateLifeArea: (input: IpcRequest<typeof IPC_CHANNELS.LIFE_UPDATE_AREA>) => Promise<boolean>;
  createLifeVision: (input: IpcRequest<typeof IPC_CHANNELS.LIFE_CREATE_VISION>) => Promise<boolean>;
  updateLifeVision: (input: IpcRequest<typeof IPC_CHANNELS.LIFE_UPDATE_VISION>) => Promise<boolean>;
  deleteLifeVision: (id: string) => Promise<boolean>;

  createGoal: (input: IpcRequest<typeof IPC_CHANNELS.GOALS_CREATE>) => Promise<boolean>;
  updateGoal: (input: IpcRequest<typeof IPC_CHANNELS.GOALS_UPDATE>) => Promise<boolean>;
  createGoalMilestone: (
    input: IpcRequest<typeof IPC_CHANNELS.GOALS_CREATE_MILESTONE>,
  ) => Promise<boolean>;
  updateGoalMilestone: (
    input: IpcRequest<typeof IPC_CHANNELS.GOALS_UPDATE_MILESTONE>,
  ) => Promise<boolean>;
  deleteGoalMilestone: (id: string) => Promise<boolean>;

  createProject: (input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_CREATE>) => Promise<boolean>;
  updateProject: (input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_UPDATE>) => Promise<boolean>;
  createProjectMilestone: (
    input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_CREATE_MILESTONE>,
  ) => Promise<boolean>;
  updateProjectMilestone: (
    input: IpcRequest<typeof IPC_CHANNELS.PROJECTS_UPDATE_MILESTONE>,
  ) => Promise<boolean>;
  deleteProjectMilestone: (id: string) => Promise<boolean>;

  createTask: (input: IpcRequest<typeof IPC_CHANNELS.TASKS_CREATE>) => Promise<boolean>;
  updateTask: (input: IpcRequest<typeof IPC_CHANNELS.TASKS_UPDATE>) => Promise<boolean>;
  postponeTask: (input: IpcRequest<typeof IPC_CHANNELS.TASKS_POSTPONE>) => Promise<boolean>;
  addTaskDependency: (
    input: IpcRequest<typeof IPC_CHANNELS.TASKS_ADD_DEPENDENCY>,
  ) => Promise<boolean>;
  removeTaskDependency: (
    input: IpcRequest<typeof IPC_CHANNELS.TASKS_REMOVE_DEPENDENCY>,
  ) => Promise<boolean>;
  deleteTask: (id: string) => Promise<boolean>;

  setAvailabilityRule: (
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_SET_AVAILABILITY_RULE>,
  ) => Promise<boolean>;
  createCalendarEvent: (
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_CREATE_EVENT>,
  ) => Promise<boolean>;
  deleteCalendarEvent: (id: string) => Promise<boolean>;
  createTimeBlock: (
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_CREATE_TIME_BLOCK>,
  ) => Promise<boolean>;
  updateTimeBlock: (
    input: IpcRequest<typeof IPC_CHANNELS.PLANNER_UPDATE_TIME_BLOCK>,
  ) => Promise<boolean>;
  deleteTimeBlock: (id: string) => Promise<boolean>;
  generatePlanProposal: () => Promise<boolean>;
  applyPlanProposal: () => Promise<boolean>;

  startFocusSession: (input?: IpcRequest<typeof IPC_CHANNELS.FOCUS_START>) => Promise<boolean>;
  pauseFocusSession: (sessionId: string) => Promise<boolean>;
  resumeFocusSession: (sessionId: string) => Promise<boolean>;
  stopFocusSession: (input: IpcRequest<typeof IPC_CHANNELS.FOCUS_STOP>) => Promise<boolean>;
  logFocusInterruption: (
    input: IpcRequest<typeof IPC_CHANNELS.FOCUS_LOG_INTERRUPTION>,
  ) => Promise<boolean>;

  createHabit: (input: IpcRequest<typeof IPC_CHANNELS.HABITS_CREATE>) => Promise<boolean>;
  updateHabit: (input: IpcRequest<typeof IPC_CHANNELS.HABITS_UPDATE>) => Promise<boolean>;
  logHabit: (input: IpcRequest<typeof IPC_CHANNELS.HABITS_LOG>) => Promise<boolean>;
  createRoutine: (input: IpcRequest<typeof IPC_CHANNELS.ROUTINES_CREATE>) => Promise<boolean>;
  updateRoutine: (input: IpcRequest<typeof IPC_CHANNELS.ROUTINES_UPDATE>) => Promise<boolean>;
  deleteRoutine: (id: string) => Promise<boolean>;

  updateAiConfig: (input: IpcRequest<typeof IPC_CHANNELS.AI_UPDATE_CONFIG>) => Promise<boolean>;
  createAiConversation: (title?: string) => Promise<boolean>;
  sendAiMessage: (content: string) => Promise<boolean>;
  approveAiAction: (actionId: string) => Promise<boolean>;
  rejectAiAction: (actionId: string) => Promise<boolean>;
}

function formatError(error: { code: string; message: string }): string {
  return `${error.code}: ${error.message}`;
}

export const useHayatStore = create<HayatState>((set, get) => {
  async function fetchDomainState(): Promise<void> {
    const api = getHayatApi();
    const state = get();
    const [
      overviewRes,
      areasRes,
      visionsRes,
      goalsRes,
      projectsRes,
      tasksRes,
      allTasksRes,
      plannerRes,
      focusRes,
      habitsRes,
      analyticsRes,
      aiRes,
    ] = await Promise.all([
      api.getOverview(),
      api.listLifeAreas({ includeArchived: state.includeArchivedAreas }),
      api.listLifeVisions(),
      api.listGoals({ includeArchived: state.includeArchivedGoals }),
      api.listProjects({ includeArchived: state.includeArchivedProjects }),
      api.listTasks({
        view: state.taskView,
        ...(state.taskSearch.trim() ? { search: state.taskSearch.trim() } : {}),
      }),
      api.listTasks({ view: 'all' }),
      api.getPlannerOverview({
        startDate: state.plannerStartDate,
        days: state.plannerDays,
      }),
      api.getFocusState(),
      api.listHabits({ includeArchived: state.includeArchivedHabits }),
      api.getAnalyticsReport({
        startDate: state.analyticsStartDate,
        endDate: state.analyticsEndDate,
        ...(state.analyticsLifeAreaId ? { lifeAreaId: state.analyticsLifeAreaId } : {}),
      }),
      api.getAiState({
        ...(state.activeAiConversationId ? { conversationId: state.activeAiConversationId } : {}),
      }),
    ]);

    const firstFailure = [
      overviewRes,
      areasRes,
      visionsRes,
      goalsRes,
      projectsRes,
      tasksRes,
      allTasksRes,
      plannerRes,
      focusRes,
      habitsRes,
      analyticsRes,
      aiRes,
    ].find((r) => !r.ok);
    if (firstFailure && !firstFailure.ok) {
      set({ error: formatError(firstFailure.error) });
      return;
    }

    if (
      overviewRes.ok &&
      areasRes.ok &&
      visionsRes.ok &&
      goalsRes.ok &&
      projectsRes.ok &&
      tasksRes.ok &&
      allTasksRes.ok &&
      plannerRes.ok &&
      focusRes.ok &&
      habitsRes.ok &&
      analyticsRes.ok &&
      aiRes.ok
    ) {
      set({
        overview: overviewRes.data,
        lifeAreas: areasRes.data.areas,
        lifeVisions: visionsRes.data.visions,
        goals: goalsRes.data.goals,
        projects: projectsRes.data.projects,
        tasks: tasksRes.data.tasks,
        allTasks: allTasksRes.data.tasks,
        tags: tasksRes.data.tags,
        planner: plannerRes.data,
        focus: focusRes.data,
        habits: habitsRes.data.habits,
        routines: habitsRes.data.routines,
        analytics: analyticsRes.data,
        ai: aiRes.data,
        activeAiConversationId: aiRes.data.activeConversationId,
      });
    }
  }

  async function runMutation<T>(
    operation: () => Promise<
      { ok: true; data: T } | { ok: false; error: { code: string; message: string } }
    >,
    successMessage: string,
  ): Promise<boolean> {
    set({ busy: true, error: null, notice: null });
    try {
      const result = await operation();
      if (!result.ok) {
        set({ busy: false, error: formatError(result.error) });
        return false;
      }
      await fetchDomainState();
      set({ busy: false, notice: successMessage });
      return true;
    } catch (error) {
      set({
        busy: false,
        error: error instanceof Error ? error.message : 'Operation failed.',
      });
      return false;
    }
  }

  return {
    activeSection: 'command',
    sidebarCollapsed: false,
    taskView: 'inbox',
    taskSearch: '',
    plannerStartDate: getTodayIso(),
    plannerDays: 7,
    analyticsStartDate: addDaysIso(getTodayIso(), -13),
    analyticsEndDate: getTodayIso(),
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

    setActiveSection: (activeSection) => set({ activeSection }),
    toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
    setTaskView: (taskView) => {
      set({ taskView });
      void get().refreshWorkspaceData();
    },
    setTaskSearch: (taskSearch) => {
      set({ taskSearch });
      void get().refreshWorkspaceData();
    },
    setPlannerWindow: async (plannerStartDate, plannerDays) => {
      set({ plannerStartDate, plannerDays, planProposal: null });
      await get().refreshWorkspaceData();
    },
    setAnalyticsFilters: async (analyticsStartDate, analyticsEndDate, analyticsLifeAreaId) => {
      set({ analyticsStartDate, analyticsEndDate, analyticsLifeAreaId });
      await get().refreshWorkspaceData();
    },
    selectAiConversation: async (activeAiConversationId) => {
      set({ activeAiConversationId });
      await get().refreshWorkspaceData();
    },
    setIncludeArchivedAreas: async (value) => {
      set({ includeArchivedAreas: value });
      await get().refreshWorkspaceData();
    },
    setIncludeArchivedGoals: async (value) => {
      set({ includeArchivedGoals: value });
      await get().refreshWorkspaceData();
    },
    setIncludeArchivedProjects: async (value) => {
      set({ includeArchivedProjects: value });
      await get().refreshWorkspaceData();
    },
    setIncludeArchivedHabits: async (value) => {
      set({ includeArchivedHabits: value });
      await get().refreshWorkspaceData();
    },
    clearFeedback: () => set({ error: null, notice: null }),
    clearPlanProposal: () => set({ planProposal: null }),

    loadAll: async () => {
      set({ loading: true, error: null, notice: null });
      try {
        const api = getHayatApi();
        const [statusRes, themeRes] = await Promise.all([
          api.getSystemStatus(),
          api.getSetting('theme'),
        ]);
        if (!statusRes.ok) {
          set({ loading: false, error: formatError(statusRes.error) });
          return;
        }
        if (!themeRes.ok) {
          set({ loading: false, error: formatError(themeRes.error) });
          return;
        }
        const parsedTheme = ThemeSchema.safeParse(themeRes.data.value);
        set({
          status: statusRes.data,
          theme: parsedTheme.success ? parsedTheme.data : 'system',
        });
        await fetchDomainState();
        set({ loading: false });
      } catch (error) {
        set({
          loading: false,
          error: error instanceof Error ? error.message : 'Unable to reach the application API.',
        });
      }
    },

    refreshWorkspaceData: async () => {
      try {
        await fetchDomainState();
      } catch (error) {
        set({
          error: error instanceof Error ? error.message : 'Unable to refresh workspace data.',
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
        const [statusRes, themeRes] = await Promise.all([
          getHayatApi().getSystemStatus(),
          getHayatApi().getSetting('theme'),
        ]);
        const parsedTheme = themeRes.ok ? ThemeSchema.safeParse(themeRes.data.value) : null;
        await fetchDomainState();
        set((state) => ({
          busy: false,
          notice: 'Backup restored and verified.',
          status: statusRes.ok ? statusRes.data : state.status,
          theme: parsedTheme?.success ? parsedTheme.data : state.theme,
        }));
      } catch (error) {
        set({
          busy: false,
          error: error instanceof Error ? error.message : 'Unable to restore the backup.',
        });
      }
    },

    createLifeArea: (input) =>
      runMutation(() => getHayatApi().createLifeArea(input), 'Life area created.'),
    updateLifeArea: (input) =>
      runMutation(() => getHayatApi().updateLifeArea(input), 'Life area updated.'),
    createLifeVision: (input) =>
      runMutation(() => getHayatApi().createLifeVision(input), 'Life vision saved.'),
    updateLifeVision: (input) =>
      runMutation(() => getHayatApi().updateLifeVision(input), 'Life vision updated.'),
    deleteLifeVision: (id) =>
      runMutation(() => getHayatApi().deleteLifeVision(id), 'Life vision removed.'),

    createGoal: (input) => runMutation(() => getHayatApi().createGoal(input), 'Goal created.'),
    updateGoal: (input) => runMutation(() => getHayatApi().updateGoal(input), 'Goal updated.'),
    createGoalMilestone: (input) =>
      runMutation(() => getHayatApi().createGoalMilestone(input), 'Milestone added.'),
    updateGoalMilestone: (input) =>
      runMutation(() => getHayatApi().updateGoalMilestone(input), 'Milestone updated.'),
    deleteGoalMilestone: (id) =>
      runMutation(() => getHayatApi().deleteGoalMilestone(id), 'Milestone removed.'),

    createProject: (input) =>
      runMutation(() => getHayatApi().createProject(input), 'Project created.'),
    updateProject: (input) =>
      runMutation(() => getHayatApi().updateProject(input), 'Project updated.'),
    createProjectMilestone: (input) =>
      runMutation(() => getHayatApi().createProjectMilestone(input), 'Project milestone added.'),
    updateProjectMilestone: (input) =>
      runMutation(() => getHayatApi().updateProjectMilestone(input), 'Project milestone updated.'),
    deleteProjectMilestone: (id) =>
      runMutation(() => getHayatApi().deleteProjectMilestone(id), 'Project milestone removed.'),

    createTask: (input) => runMutation(() => getHayatApi().createTask(input), 'Task saved.'),
    updateTask: (input) => runMutation(() => getHayatApi().updateTask(input), 'Task updated.'),
    postponeTask: (input) =>
      runMutation(() => getHayatApi().postponeTask(input), 'Task postponed.'),
    addTaskDependency: (input) =>
      runMutation(() => getHayatApi().addTaskDependency(input), 'Dependency added.'),
    removeTaskDependency: (input) =>
      runMutation(() => getHayatApi().removeTaskDependency(input), 'Dependency removed.'),
    deleteTask: (id) => runMutation(() => getHayatApi().deleteTask(id), 'Task deleted.'),

    setAvailabilityRule: (input) =>
      runMutation(() => getHayatApi().setAvailabilityRule(input), 'Availability rule updated.'),
    createCalendarEvent: (input) =>
      runMutation(() => getHayatApi().createCalendarEvent(input), 'Fixed commitment added.'),
    deleteCalendarEvent: (id) =>
      runMutation(() => getHayatApi().deleteCalendarEvent(id), 'Fixed commitment removed.'),
    createTimeBlock: (input) =>
      runMutation(() => getHayatApi().createTimeBlock(input), 'Time block scheduled.'),
    updateTimeBlock: (input) =>
      runMutation(() => getHayatApi().updateTimeBlock(input), 'Time block updated.'),
    deleteTimeBlock: (id) =>
      runMutation(() => getHayatApi().deleteTimeBlock(id), 'Time block removed.'),

    generatePlanProposal: async () => {
      set({ busy: true, error: null, notice: null });
      try {
        const { plannerStartDate, plannerDays } = get();
        const result = await getHayatApi().generatePlanProposal({
          startDate: plannerStartDate,
          days: plannerDays,
        });
        if (!result.ok) {
          set({ busy: false, error: formatError(result.error) });
          return false;
        }
        set({
          busy: false,
          planProposal: result.data,
          notice: `Generated schedule proposal (${result.data.proposedBlocks.length} blocks). Review and approve to save.`,
        });
        return true;
      } catch (error) {
        set({
          busy: false,
          error: error instanceof Error ? error.message : 'Unable to generate schedule proposal.',
        });
        return false;
      }
    },

    applyPlanProposal: async () => {
      const proposal = get().planProposal;
      if (!proposal) {
        return false;
      }
      const ok = await runMutation(
        () =>
          getHayatApi().applyPlanProposal({
            approve: true,
            blocks: proposal.proposedBlocks.map((b) => ({
              taskId: b.taskId,
              title: b.title,
              startAt: b.startAt,
              endAt: b.endAt,
            })),
          }),
        'Approved schedule proposal applied.',
      );
      if (ok) {
        set({ planProposal: null });
      }
      return ok;
    },

    startFocusSession: (input = {}) =>
      runMutation(() => getHayatApi().startFocusSession(input), 'Focus session started.'),
    pauseFocusSession: (sessionId) =>
      runMutation(() => getHayatApi().pauseFocusSession(sessionId), 'Focus session paused.'),
    resumeFocusSession: (sessionId) =>
      runMutation(() => getHayatApi().resumeFocusSession(sessionId), 'Focus session resumed.'),
    stopFocusSession: (input) =>
      runMutation(() => getHayatApi().stopFocusSession(input), 'Focus session recorded.'),
    logFocusInterruption: (input) =>
      runMutation(() => getHayatApi().logFocusInterruption(input), 'Interruption logged.'),

    createHabit: (input) => runMutation(() => getHayatApi().createHabit(input), 'Habit created.'),
    updateHabit: (input) => runMutation(() => getHayatApi().updateHabit(input), 'Habit updated.'),
    logHabit: (input) => runMutation(() => getHayatApi().logHabit(input), 'Habit logged.'),
    createRoutine: (input) =>
      runMutation(() => getHayatApi().createRoutine(input), 'Routine created.'),
    updateRoutine: (input) =>
      runMutation(() => getHayatApi().updateRoutine(input), 'Routine updated.'),
    deleteRoutine: (id) => runMutation(() => getHayatApi().deleteRoutine(id), 'Routine deleted.'),

    updateAiConfig: (input) =>
      runMutation(() => getHayatApi().updateAiConfig(input), 'AI provider settings saved.'),
    createAiConversation: async (title) => {
      set({ busy: true, error: null, notice: null });
      try {
        const result = await getHayatApi().createAiConversation(title ? { title } : {});
        if (!result.ok) {
          set({ busy: false, error: formatError(result.error) });
          return false;
        }
        set({ activeAiConversationId: result.data.id });
        await fetchDomainState();
        set({ busy: false, notice: 'New AI session started.' });
        return true;
      } catch (error) {
        set({
          busy: false,
          error: error instanceof Error ? error.message : 'Unable to start AI session.',
        });
        return false;
      }
    },
    sendAiMessage: async (content) => {
      set({ busy: true, error: null, notice: null });
      try {
        const activeId = get().activeAiConversationId;
        const result = await getHayatApi().sendAiMessage({
          ...(activeId ? { conversationId: activeId } : {}),
          content,
        });
        if (!result.ok) {
          set({ busy: false, error: formatError(result.error) });
          return false;
        }
        set({ activeAiConversationId: result.data.conversation.id });
        await fetchDomainState();
        set({ busy: false });
        return true;
      } catch (error) {
        set({
          busy: false,
          error: error instanceof Error ? error.message : 'Unable to send message to AI assistant.',
        });
        return false;
      }
    },
    approveAiAction: (actionId) =>
      runMutation(
        () => getHayatApi().approveAiAction(actionId, true),
        'Approved AI action executed and logged.',
      ),
    rejectAiAction: (actionId) =>
      runMutation(() => getHayatApi().rejectAiAction(actionId), 'AI suggestion rejected.'),
  };
});
