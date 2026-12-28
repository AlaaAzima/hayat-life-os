import { useState } from 'react';
import {
  BarChart3,
  Bot,
  Calendar,
  CheckSquare,
  Compass,
  Flame,
  FolderKanban,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Timer,
} from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useHayatStore, type NavSection } from '@/hooks/useHayatStore';
import { cn } from '@/lib/utils';

const NAV_ITEMS: ReadonlyArray<{
  readonly id: NavSection;
  readonly label: string;
  readonly icon: typeof LayoutDashboard;
}> = [
  { id: 'command', label: 'Command Center', icon: LayoutDashboard },
  { id: 'life', label: 'My Life', icon: Compass },
  { id: 'goals', label: 'Goals & Projects', icon: FolderKanban },
  { id: 'planner', label: 'Planner', icon: Calendar },
  { id: 'tasks', label: 'Tasks & Inbox', icon: CheckSquare },
  { id: 'habits', label: 'Habits & Routines', icon: Flame },
  { id: 'focus', label: 'Focus & Execution', icon: Timer },
  { id: 'analytics', label: 'Analytics & Insights', icon: BarChart3 },
  { id: 'ai', label: 'AI Life Assistant', icon: Bot },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export interface AppShellProps {
  readonly children: React.ReactNode;
}

export function AppShell({ children }: AppShellProps): React.JSX.Element {
  const {
    activeSection,
    sidebarCollapsed,
    taskSearch,
    loading,
    busy,
    error,
    notice,
    overview,
    setActiveSection,
    toggleSidebar,
    setTaskView,
    setTaskSearch,
    loadAll,
    createTask,
    clearFeedback,
  } = useHayatStore();

  const [quickCapture, setQuickCapture] = useState('');

  async function handleQuickCapture(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const title = quickCapture.trim();
    if (!title) {
      return;
    }
    const ok = await createTask({ title, status: 'inbox' });
    if (ok) {
      setQuickCapture('');
    }
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      <aside
        aria-label="Primary navigation"
        className={cn(
          'flex shrink-0 flex-col border-r bg-card transition-all',
          sidebarCollapsed ? 'w-[72px]' : 'w-60',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-4">
          {!sidebarCollapsed ? (
            <div className="flex flex-col">
              <span className="text-base font-semibold tracking-tight">HAYAT</span>
              <span className="text-[11px] text-muted-foreground">Personal Life OS</span>
            </div>
          ) : (
            <span className="mx-auto text-sm font-semibold">H</span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            onClick={toggleSidebar}
            className="px-2"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </Button>
        </div>

        <nav className="flex flex-1 flex-col gap-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            const badgeCount =
              item.id === 'tasks' && overview ? overview.counts.inboxTasks : undefined;

            return (
              <button
                key={item.id}
                type="button"
                aria-current={active ? 'page' : undefined}
                onClick={() => setActiveSection(item.id)}
                className={cn(
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-left text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  sidebarCollapsed && 'justify-center px-2',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed ? <span className="flex-1">{item.label}</span> : null}
                {!sidebarCollapsed && badgeCount !== undefined && badgeCount > 0 ? (
                  <span
                    className={cn(
                      'rounded-full px-2 py-0.5 text-[11px]',
                      active ? 'bg-primary-foreground/20 text-primary-foreground' : 'bg-secondary',
                    )}
                  >
                    {badgeCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b bg-card px-6">
          <div className="flex flex-1 items-center gap-3">
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search tasks"
                placeholder="Search tasks..."
                value={taskSearch}
                onChange={(event) => {
                  setTaskSearch(event.target.value);
                  if (activeSection !== 'tasks') {
                    setTaskView('all');
                    setActiveSection('tasks');
                  }
                }}
                className="pl-8"
              />
            </div>

            <form
              onSubmit={(e) => void handleQuickCapture(e)}
              className="flex max-w-sm flex-1 gap-2"
            >
              <Input
                aria-label="Quick capture to Smart Inbox"
                placeholder="Quick capture to Inbox..."
                value={quickCapture}
                onChange={(event) => setQuickCapture(event.target.value)}
              />
              <Button type="submit" size="sm" disabled={busy || !quickCapture.trim()}>
                <Plus className="h-4 w-4" />
                Capture
              </Button>
            </form>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Refresh workspace"
              disabled={loading || busy}
              onClick={() => void loadAll()}
            >
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            <Button
              type="button"
              variant={activeSection === 'settings' ? 'default' : 'outline'}
              size="sm"
              aria-label="Open Settings"
              onClick={() => setActiveSection('settings')}
            >
              <Settings className="h-4 w-4" />
            </Button>
          </div>
        </header>

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-6">
          {error ? (
            <Alert variant="destructive">
              <div className="flex items-center justify-between gap-4">
                <span>{error}</span>
                <Button variant="outline" size="sm" onClick={clearFeedback}>
                  Dismiss
                </Button>
              </div>
            </Alert>
          ) : null}
          {notice ? (
            <Alert>
              <div className="flex items-center justify-between gap-4">
                <span>{notice}</span>
                <Button variant="outline" size="sm" onClick={clearFeedback}>
                  Dismiss
                </Button>
              </div>
            </Alert>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
