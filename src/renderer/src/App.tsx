import { useEffect } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { useHayatStore } from '@/hooks/useHayatStore';
import { AiAssistantView } from '@/views/AiAssistantView';
import { AnalyticsView } from '@/views/AnalyticsView';
import { CommandCenterView } from '@/views/CommandCenterView';
import { FocusView } from '@/views/FocusView';
import { GoalsProjectsView } from '@/views/GoalsProjectsView';
import { HabitsView } from '@/views/HabitsView';
import { MyLifeView } from '@/views/MyLifeView';
import { PlannerView } from '@/views/PlannerView';
import { SettingsView } from '@/views/SettingsView';
import { TasksInboxView } from '@/views/TasksInboxView';

export function App(): React.JSX.Element {
  const activeSection = useHayatStore((state) => state.activeSection);
  const theme = useHayatStore((state) => state.theme);
  const loadAll = useHayatStore((state) => state.loadAll);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme !== 'system') {
      root.classList.toggle('dark', theme === 'dark');
      return;
    }

    const mediaQuery =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-color-scheme: dark)')
        : null;

    const applySystemTheme = (matches: boolean): void => {
      root.classList.toggle('dark', matches);
    };

    applySystemTheme(mediaQuery?.matches ?? false);
    if (!mediaQuery) {
      return;
    }

    const handleChange = (event: MediaQueryListEvent): void => {
      applySystemTheme(event.matches);
    };
    mediaQuery.addEventListener('change', handleChange);
    return () => {
      mediaQuery.removeEventListener('change', handleChange);
    };
  }, [theme]);

  return (
    <AppShell>
      {activeSection === 'command' ? <CommandCenterView /> : null}
      {activeSection === 'life' ? <MyLifeView /> : null}
      {activeSection === 'goals' ? <GoalsProjectsView /> : null}
      {activeSection === 'planner' ? <PlannerView /> : null}
      {activeSection === 'tasks' ? <TasksInboxView /> : null}
      {activeSection === 'habits' ? <HabitsView /> : null}
      {activeSection === 'focus' ? <FocusView /> : null}
      {activeSection === 'analytics' ? <AnalyticsView /> : null}
      {activeSection === 'ai' ? <AiAssistantView /> : null}
      {activeSection === 'settings' ? <SettingsView /> : null}
    </AppShell>
  );
}
