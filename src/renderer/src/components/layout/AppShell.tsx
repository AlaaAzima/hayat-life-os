import { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Bot,
  Calendar,
  CheckSquare,
  Compass,
  Flame,
  FolderKanban,
  HelpCircle,
  Languages,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Smartphone,
  Timer,
} from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useHayatStore, type NavSection } from '@/hooks/useHayatStore';
import { NAV_LABELS, SHELL_STRINGS } from '@/lib/i18n';
import { cn } from '@/lib/utils';

const NAV_ITEMS: ReadonlyArray<{
  readonly id: NavSection;
  readonly icon: typeof LayoutDashboard;
}> = [
  { id: 'command', icon: LayoutDashboard },
  { id: 'life', icon: Compass },
  { id: 'goals', icon: FolderKanban },
  { id: 'planner', icon: Calendar },
  { id: 'tasks', icon: CheckSquare },
  { id: 'habits', icon: Flame },
  { id: 'focus', icon: Timer },
  { id: 'wellbeing', icon: Smartphone },
  { id: 'journal', icon: BookOpen },
  { id: 'analytics', icon: BarChart3 },
  { id: 'ai', icon: Bot },
  { id: 'guide', icon: HelpCircle },
  { id: 'settings', icon: Settings },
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
    language,
    setActiveSection,
    toggleSidebar,
    setTaskView,
    setTaskSearch,
    setLanguage,
    loadAll,
    createTask,
    clearFeedback,
  } = useHayatStore();

  const labels = NAV_LABELS[language];
  const strings = SHELL_STRINGS[language];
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
          'flex shrink-0 flex-col border-e bg-card transition-all',
          sidebarCollapsed ? 'w-[72px]' : 'w-60',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-4">
          {!sidebarCollapsed ? (
            <div className="flex flex-col">
              <span className="text-base font-semibold tracking-tight">HAYAT</span>
              <span className="text-[11px] text-muted-foreground">{strings.appSubtitle}</span>
            </div>
          ) : (
            <span className="mx-auto text-sm font-semibold">H</span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={sidebarCollapsed ? strings.expandSidebar : strings.collapseSidebar}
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
                  'flex items-center gap-3 rounded-lg px-3 py-2 text-start text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  active
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                  sidebarCollapsed && 'justify-center px-2',
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {!sidebarCollapsed ? <span className="flex-1">{labels[item.id]}</span> : null}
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
              <Search className="pointer-events-none absolute start-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                aria-label="Search tasks"
                placeholder={strings.searchPlaceholder}
                value={taskSearch}
                onChange={(event) => {
                  setTaskSearch(event.target.value);
                  if (activeSection !== 'tasks') {
                    setTaskView('all');
                    setActiveSection('tasks');
                  }
                }}
                className="ps-8"
              />
            </div>

            <form
              onSubmit={(e) => void handleQuickCapture(e)}
              className="flex max-w-sm flex-1 gap-2"
            >
              <Input
                aria-label="Quick capture to Smart Inbox"
                placeholder={strings.quickCapturePlaceholder}
                value={quickCapture}
                onChange={(event) => setQuickCapture(event.target.value)}
              />
              <Button type="submit" size="sm" disabled={busy || !quickCapture.trim()}>
                <Plus className="h-4 w-4" />
                {strings.captureButton}
              </Button>
            </form>
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Switch language"
              disabled={loading || busy}
              onClick={() => void setLanguage(language === 'en' ? 'ar' : 'en')}
            >
              <Languages className="h-4 w-4" />
              {strings.languageToggleLabel}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Refresh workspace"
              disabled={loading || busy}
              onClick={() => void loadAll()}
            >
              <RefreshCw className="h-4 w-4" />
              {strings.refreshButton}
            </Button>
            <Button
              type="button"
              variant={activeSection === 'settings' ? 'default' : 'outline'}
              size="sm"
              aria-label={strings.openSettings}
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
                  {strings.dismissButton}
                </Button>
              </div>
            </Alert>
          ) : null}
          {notice ? (
            <Alert>
              <div className="flex items-center justify-between gap-4">
                <span>{notice}</span>
                <Button variant="outline" size="sm" onClick={clearFeedback}>
                  {strings.dismissButton}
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
