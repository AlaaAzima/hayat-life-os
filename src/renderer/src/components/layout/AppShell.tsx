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
  Volume2,
  VolumeX,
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
    soundEnabled,
    setActiveSection,
    toggleSidebar,
    setTaskView,
    setTaskSearch,
    setLanguage,
    setSoundEnabled,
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
          'flex shrink-0 flex-col border-e border-border bg-surface-subtle/90 transition-all duration-200',
          sidebarCollapsed ? 'w-[74px]' : 'w-64',
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-border px-4">
          {!sidebarCollapsed ? (
            <div className="flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-xs font-semibold tracking-wider text-primary shadow-[0_1px_4px_rgba(41,41,35,0.04)]"
              >
                ح
              </span>
              <div className="flex flex-col leading-tight">
                <span className="text-[15px] font-semibold tracking-tight text-foreground">
                  HAYAT
                </span>
                <span className="text-[11px] text-muted-foreground">{strings.appSubtitle}</span>
              </div>
            </div>
          ) : (
            <span className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-card text-xs font-semibold text-primary">
              H
            </span>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={sidebarCollapsed ? strings.expandSidebar : strings.collapseSidebar}
            onClick={toggleSidebar}
            className="h-7 w-7 px-0"
          >
            {sidebarCollapsed ? (
              <PanelLeftOpen className="h-3.5 w-3.5" />
            ) : (
              <PanelLeftClose className="h-3.5 w-3.5" />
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
                  'group relative flex items-center gap-3 rounded-lg px-3 py-2 text-start text-[13px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/40',
                  active
                    ? 'bg-card text-foreground shadow-[0_1px_6px_-2px_rgba(41,41,35,0.08)] ring-1 ring-border'
                    : 'text-muted-foreground hover:translate-x-0.5 hover:bg-accent/70 hover:text-foreground',
                  sidebarCollapsed && 'justify-center px-2 hover:translate-x-0',
                )}
              >
                {active && !sidebarCollapsed ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-2 start-0.5 w-[3px] rounded-full bg-primary"
                  />
                ) : null}
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0 transition-colors',
                    active ? 'text-primary' : 'text-muted-foreground group-hover:text-primary',
                  )}
                />
                {!sidebarCollapsed ? (
                  <span className="flex-1 truncate">{labels[item.id]}</span>
                ) : null}
                {!sidebarCollapsed && badgeCount !== undefined && badgeCount > 0 ? (
                  <span
                    className={cn(
                      'rounded-md px-1.5 py-0.5 text-[11px] font-medium',
                      active
                        ? 'bg-primary/15 text-foreground'
                        : 'bg-secondary text-muted-foreground',
                    )}
                  >
                    {badgeCount}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        {!sidebarCollapsed ? (
          <div className="border-t border-border px-4 py-3 text-[11px] text-muted-foreground">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-success align-middle me-1.5" />
            {language === 'ar' ? 'مساحة محلية هادئة · SQLite' : 'Local-first · Calm & Private'}
          </div>
        ) : null}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-border bg-background/85 px-6 backdrop-blur-md">
          <div className="flex flex-1 items-center gap-3">
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" />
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
                className="bg-surface-subtle ps-9"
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
                className="bg-surface-subtle"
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
              sound={false}
              aria-label={soundEnabled ? strings.soundOnLabel : strings.soundOffLabel}
              onClick={() => void setSoundEnabled(!soundEnabled)}
              className="px-2.5"
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4 text-primary" />
              ) : (
                <VolumeX className="h-4 w-4 text-muted-foreground" />
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              aria-label="Switch language"
              disabled={loading || busy}
              onClick={() => void setLanguage(language === 'en' ? 'ar' : 'en')}
            >
              <Languages className="h-4 w-4 text-primary" />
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
              <RefreshCw className={cn('h-4 w-4', loading && 'animate-spin')} />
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

        <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-8 py-8">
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
            <Alert className="border-success/45 bg-success/12">
              <div className="flex items-center justify-between gap-4">
                <span>{notice}</span>
                <Button variant="outline" size="sm" onClick={clearFeedback}>
                  {strings.dismissButton}
                </Button>
              </div>
            </Alert>
          ) : null}
          <div key={activeSection} className="hayat-page-enter flex flex-col gap-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
