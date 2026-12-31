import {
  ArrowRight,
  BarChart3,
  Bot,
  Calendar,
  CheckCircle2,
  Compass,
  Flame,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react';
import heroWorkspaceImg from '@/assets/hero-workspace.jpg';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { ProgressBar } from '@/components/ui/progress';
import { useHayatStore } from '@/hooks/useHayatStore';
import { labelValue, tr } from '@/lib/i18n';
import { cn } from '@/lib/utils';

function getGreeting(isAr: boolean): string {
  const hour = new Date().getHours();
  if (isAr) {
    if (hour < 12) return 'صباح الرَواق والوضوح';
    if (hour < 18) return 'يوم هادئ ومُثمر';
    return 'مساء التأمل والسكينة';
  }
  if (hour < 12) return 'Good morning, welcome back';
  if (hour < 18) return 'Good afternoon, stay grounded';
  return 'Good evening, wind down intentionally';
}

function formatReadableDate(isoDate: string, isAr: boolean): string {
  try {
    const dt = new Date(`${isoDate}T12:00:00`);
    return new Intl.DateTimeFormat(isAr ? 'ar-EG' : 'en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(dt);
  } catch {
    return isoDate;
  }
}

export function CommandCenterView(): React.JSX.Element {
  const {
    overview,
    planner,
    analytics,
    language,
    loading,
    setActiveSection,
    setTaskView,
    updateTask,
    logHabit,
  } = useHayatStore();

  const isAr = language === 'ar';
  const t = (en: string, ar: string): string => tr(language, en, ar);

  if (loading && !overview) {
    return (
      <div className="rounded-xl border border-border bg-card p-8">
        <p className="text-sm text-muted-foreground">
          {t('Preparing your personal workspace...', 'جاري تجهيز مساحتك اليومية...')}
        </p>
      </div>
    );
  }

  if (!overview) {
    return (
      <EmptyState
        title={t('Overview unavailable', 'لوحة البداية غير متاحة')}
        description={t(
          'Refresh the workspace to load your local life operating system data.',
          'حدّث مساحة العمل لتحميل بياناتك المحلية.',
        )}
        illustrationSrc={heroWorkspaceImg}
      />
    );
  }

  const {
    todayDate,
    counts,
    lifeAreas,
    activeGoals,
    activeProjects,
    overdueTasks,
    upcomingTasks,
    todayTimeBlocks,
    todayHabits,
    activeFocusSession,
  } = overview;

  const priorityTasks = [
    ...overdueTasks,
    ...upcomingTasks.filter((task) => !overdueTasks.some((o) => o.id === task.id)),
  ].slice(0, 6);

  const mainFocusTask = priorityTasks[0] ?? null;
  const weekDays = planner?.dayWorkloads ?? [];
  const leastAttentionArea = analytics?.lifeAreaBreakdown
    ? [...analytics.lifeAreaBreakdown].sort(
        (a, b) => a.attentionSharePercent - b.attentionSharePercent,
      )[0]
    : undefined;

  return (
    <div className="flex flex-col gap-10">
      <section className="grid grid-cols-1 items-center gap-8 border-b border-border pb-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-md border border-rose/55 bg-rose/20 px-2.5 py-0.5 text-[11px] font-medium text-foreground">
              {formatReadableDate(todayDate, isAr)}
            </span>
            <span className="text-xs text-muted-foreground">{todayDate}</span>
          </div>

          <div className="space-y-2">
            <h1 className="text-3xl font-semibold tracking-tight text-foreground sm:text-[34px]">
              {t('Command Center', 'لوحة التحكم')}
            </h1>
            <p className="text-base text-muted-foreground">
              {getGreeting(isAr)} —{' '}
              <span className="text-foreground/90">
                {t(
                  'a calm view of your day, intention, and steady progress.',
                  'نظرة هادئة على يومك، تركيزك، وأولوياتك.',
                )}
              </span>
            </p>
            <svg aria-hidden="true" viewBox="0 0 180 12" className="h-3 w-36 text-rose" fill="none">
              <path
                d="M2 8C48 2 126 2 178 7"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </div>

          <dl className="grid grid-cols-2 gap-6 pt-2 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">
                {t('Planned / Available', 'المخطط / المتاح')}
              </dt>
              <dd className="mt-1 text-xl font-semibold tracking-tight">
                {counts.todayPlannedMinutes}
                {t('m', 'د')}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  / {counts.todayAvailableMinutes}
                  {t('m', 'د')}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">{t('Focus Today', 'تركيز اليوم')}</dt>
              <dd className="mt-1 text-xl font-semibold tracking-tight text-foreground">
                {counts.todayFocusMinutes}
                {t('m', 'د')}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">
                {t('Habits Checked', 'عادات اليوم')}
              </dt>
              <dd className="mt-1 text-xl font-semibold tracking-tight">
                {counts.todayHabitsCompleted}{' '}
                <span className="text-sm font-normal text-muted-foreground">
                  / {counts.todayHabitsScheduled}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">
                {t('Inbox / Overdue', 'صندوق الوارد / متأخر')}
              </dt>
              <dd className="mt-1 text-xl font-semibold tracking-tight">
                {counts.inboxTasks}{' '}
                <span
                  className={cn(
                    'text-sm font-normal',
                    counts.overdueTasks > 0 ? 'text-destructive' : 'text-muted-foreground',
                  )}
                >
                  / {counts.overdueTasks}
                </span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="flex flex-col items-end gap-3 lg:col-span-4">
          <div className="hayat-paper-card overflow-hidden rounded-xl p-2">
            <img
              src={heroWorkspaceImg}
              alt={t('Quiet morning desk stationery illustration', 'مكتب صباحي هادئ مع دفتر وقلم')}
              className="h-44 w-full rounded-lg object-cover"
            />
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setActiveSection('analytics')}>
              <BarChart3 className="h-3.5 w-3.5 text-primary" />
              {t('Analytics', 'التحليلات')}
            </Button>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('planner')}>
              {t('Open Planner', 'افتح المخطط')}
            </Button>
            <Button size="sm" onClick={() => setActiveSection('focus')}>
              <Timer className="h-3.5 w-3.5" />
              {activeFocusSession
                ? t('Resume Focus', 'متابعة التركيز')
                : t('Start Focus', 'ابدأ التركيز')}
            </Button>
          </div>
        </div>
      </section>

      <section aria-label={t("Today's main focus", 'التركيز الرئيسي لليوم')}>
        <div className="hayat-paper-card flex flex-wrap items-center justify-between gap-4 rounded-xl bg-surface-subtle/60 px-6 py-5">
          <div className="space-y-1">
            <p className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-primary">
              <Sparkles className="h-3.5 w-3.5" />
              {t("Today's Main Focus", 'التركيز الرئيسي لليوم')}
            </p>
            {activeFocusSession ? (
              <p className="text-base font-semibold text-foreground">
                {activeFocusSession.title} ·{' '}
                <span className="font-normal text-muted-foreground">
                  {labelValue(language, activeFocusSession.status)} (
                  {activeFocusSession.targetMinutes}
                  {t('m target', 'د هدف')})
                </span>
              </p>
            ) : mainFocusTask ? (
              <p className="text-base font-semibold text-foreground">
                {mainFocusTask.title}
                {mainFocusTask.dueDate ? (
                  <span className="ms-2 text-xs font-normal text-muted-foreground">
                    · {t('Due', 'الاستحقاق')} {mainFocusTask.dueDate}
                  </span>
                ) : null}
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                {t(
                  'Your slate is clear — pick one meaningful task or begin a quiet focus session.',
                  'مساحتك صافية حالياً — اختر أولوية واحدة أو ابدأ جلسة تركيز هادئة.',
                )}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {mainFocusTask && !activeFocusSession ? (
              <Button
                size="sm"
                variant="secondary"
                sound="complete"
                onClick={() => void updateTask({ id: mainFocusTask.id, status: 'completed' })}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {t('Mark Focus Done', 'إتمام الأولوية')}
              </Button>
            ) : null}
            <Button size="sm" variant="outline" onClick={() => setActiveSection('focus')}>
              <Timer className="h-3.5 w-3.5 text-primary" />
              {activeFocusSession
                ? t('Open Active Timer', 'فتح المؤقت النشط')
                : t('Enter Focus Space', 'مساحة التركيز')}
            </Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Calendar className="h-4 w-4 text-primary" />
                {t("Today's Timeline", 'الجدول الزمني لليوم')}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t(
                  `Planned time blocks for ${todayDate}.`,
                  `كتل الوقت المجدولة ليوم ${todayDate}.`,
                )}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('planner')}>
              {t('Planner', 'المخطط')}
              <ArrowRight className={cn('h-3.5 w-3.5', isAr && 'rotate-180')} />
            </Button>
          </div>

          {todayTimeBlocks.length === 0 ? (
            <EmptyState
              title={t('No time blocks scheduled today', 'لا توجد كتل وقت مجدولة اليوم')}
              description={t(
                'Open Planner to allocate focused blocks around your availability.',
                'افتح المخطط لترتيب ساعات يومك بما يناسب توافرك.',
              )}
            />
          ) : (
            <div className="relative space-y-3 border-s border-border ps-5">
              {todayTimeBlocks.map((block) => (
                <div
                  key={block.id}
                  className="hayat-hover-row relative flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      'absolute -start-[25px] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2 border-background',
                      block.status === 'completed' ? 'bg-success' : 'bg-primary',
                    )}
                  />
                  <div>
                    <p className="font-medium text-foreground">{block.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {block.startAt.slice(11)} – {block.endAt.slice(11)} ({block.durationMinutes}
                      {t('m', 'د')})
                    </p>
                  </div>
                  <Badge variant={block.status === 'completed' ? 'success' : 'outline'}>
                    {labelValue(language, block.status)}
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4 lg:col-span-6">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="text-base font-semibold">
                {t('Tasks & Priorities', 'المهام والأولويات')}
              </h2>
              <p className="text-xs text-muted-foreground">
                {counts.overdueTasks > 0
                  ? t(
                      `${counts.overdueTasks} overdue · ${counts.openTasks} open total`,
                      `${counts.overdueTasks} متأخرة · ${counts.openTasks} إجمالي المهام المفتوحة`,
                    )
                  : t(
                      `${counts.openTasks} open · ${counts.inboxTasks} in Smart Inbox`,
                      `${counts.openTasks} مفتوحة · ${counts.inboxTasks} في صندوق الوارد`,
                    )}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('tasks')}>
              {t('All Tasks', 'كل المهام')}
              <ArrowRight className={cn('h-3.5 w-3.5', isAr && 'rotate-180')} />
            </Button>
          </div>

          {priorityTasks.length === 0 ? (
            <EmptyState
              title={t('No upcoming or overdue tasks', 'لا توجد مهام عاجلة أو متأخرة')}
              description={t(
                'Capture a new task above or organize items waiting in your Smart Inbox.',
                'استخدم الالتقاط السريع بالأعلى لإضافة مهمة جديدة أو نظّم صندوق الوارد.',
              )}
            />
          ) : (
            <div className="divide-y divide-border rounded-xl border border-border bg-card">
              {priorityTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-3 px-4 py-3 text-sm transition-colors hover:bg-surface-subtle/80"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium text-foreground">{task.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {task.isOverdue ? t('Overdue · ', 'متأخرة · ') : ''}
                      {task.dueDate
                        ? `${t('Due', 'الاستحقاق')} ${task.dueDate}`
                        : t('No due date', 'بدون تاريخ محدد')}
                      {task.lifeAreaName ? ` · ${task.lifeAreaName}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge variant={task.isOverdue ? 'destructive' : 'outline'}>
                      {labelValue(language, task.priority)}
                    </Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      sound="complete"
                      onClick={() => void updateTask({ id: task.id, status: 'completed' })}
                    >
                      {t('Complete', 'إتمام')}
                    </Button>
                    {task.isOverdue ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setTaskView('overdue');
                          setActiveSection('tasks');
                        }}
                      >
                        {t('View', 'عرض')}
                      </Button>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        <section className="space-y-4 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Flame className="h-4 w-4 text-success" />
                {t("Today's Habits", 'عادات اليوم')}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t('Check off scheduled daily commitments.', 'سجّل إنجازك لعادات اليوم.')}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('habits')}>
              {t('Habits', 'العادات')}
              <ArrowRight className={cn('h-3.5 w-3.5', isAr && 'rotate-180')} />
            </Button>
          </div>

          {todayHabits.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t(
                'No habits scheduled today. Create habits in Habits & Routines.',
                'لا توجد عادات مجدولة اليوم. أنشئ عاداتك من قسم العادات والروتين.',
              )}
            </p>
          ) : (
            <div className="space-y-2.5">
              {todayHabits.map((habit) => (
                <div
                  key={habit.id}
                  className="hayat-hover-row flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{habit.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {t('Streak', 'السلسلة')} {habit.currentStreak} · {t('Rate', 'المعدل')}{' '}
                      {habit.completionRate}%
                    </p>
                  </div>
                  <Button
                    size="sm"
                    sound="complete"
                    variant={habit.todayCompleted ? 'secondary' : 'outline'}
                    onClick={() =>
                      void logHabit({
                        habitId: habit.id,
                        logDate: todayDate,
                        completed: !habit.todayCompleted,
                      })
                    }
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {habit.todayCompleted ? t('Done', 'تمت') : t('Check', 'إتمام')}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <Target className="h-4 w-4 text-primary" />
                {t('Goals & Projects Progress', 'تقدّم الأهداف والمشاريع')}
              </h2>
              <p className="text-xs text-muted-foreground">
                {t(
                  'Active measurable outcomes and ongoing projects.',
                  'أهدافك النشطة القابلة للقياس ومشاريعك الجارية.',
                )}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('goals')}>
              {t('Manage', 'إدارة')}
              <ArrowRight className={cn('h-3.5 w-3.5', isAr && 'rotate-180')} />
            </Button>
          </div>

          {activeGoals.length === 0 && activeProjects.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              {t(
                'No active goals or projects yet. Define outcomes in Goals & Projects.',
                'لا توجد أهداف أو مشاريع نشطة بعد. أضف أهدافك من قسم الأهداف والمشاريع.',
              )}
            </p>
          ) : (
            <div className="space-y-3">
              {activeGoals.slice(0, 4).map((goal) => (
                <div
                  key={goal.id}
                  className="hayat-hover-row flex flex-col gap-2 rounded-xl border border-border bg-card px-4 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-medium">{goal.title}</span>
                    <div className="flex items-center gap-1.5">
                      {goal.isDelayed ? (
                        <Badge variant="warning">{t('Delayed', 'متأخر')}</Badge>
                      ) : null}
                      <Badge variant="outline">{goal.lifeAreaName}</Badge>
                      <span className="text-xs font-medium text-muted-foreground">
                        {goal.progress}%
                      </span>
                    </div>
                  </div>
                  <ProgressBar
                    value={goal.progress}
                    tone={goal.isDelayed ? 'rose' : 'sage'}
                    label={`${goal.title} progress`}
                  />
                </div>
              ))}

              {activeProjects.slice(0, 2).map((project) => (
                <div
                  key={project.id}
                  className="flex items-center justify-between rounded-xl border border-border bg-surface-subtle/70 px-4 py-2.5 text-sm"
                >
                  <span className="font-medium text-foreground">{project.title}</span>
                  <Badge variant={project.isDelayed ? 'destructive' : 'primary'}>
                    {project.progress}%
                  </Badge>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {weekDays.length > 0 ? (
        <section className="space-y-3">
          <div className="flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="text-base font-semibold">
                {t('Weekly Overview', 'النظرة الأسبوعية')}
              </h2>
              <p className="text-xs text-muted-foreground">
                {planner?.startDate} – {planner?.endDate} · {planner?.totalPlannedMinutes ?? 0}
                {t('m planned', 'د مخطط')} / {planner?.totalAvailableMinutes ?? 0}
                {t('m available', 'د متاح')}
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('planner')}>
              {t('Adjust Week', 'تعديل الأسبوع')}
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {weekDays.map((day) => {
              const ratio =
                day.availableMinutes > 0
                  ? Math.min(100, Math.round((day.plannedMinutes / day.availableMinutes) * 100))
                  : day.plannedMinutes > 0
                    ? 100
                    : 0;
              return (
                <div
                  key={day.date}
                  className="rounded-xl border border-border bg-card px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between font-medium">
                    <span>{day.date.slice(5)}</span>
                    <span
                      className={day.isOverloaded ? 'text-destructive' : 'text-muted-foreground'}
                    >
                      {ratio}%
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {day.plannedMinutes}
                    {t('m', 'د')} / {day.availableMinutes}
                    {t('m', 'د')}
                  </p>
                  <ProgressBar
                    value={ratio}
                    tone={day.isOverloaded ? 'rose' : 'primary'}
                    label={`${day.date} load`}
                    className="mt-2 h-1.5"
                  />
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-semibold">
              <Compass className="h-4 w-4 text-primary" />
              {t('Life Areas Snapshot', 'ملخص مجالات الحياة')}
            </h2>
            <p className="text-xs text-muted-foreground">
              {t(
                'Progress and open workload across your personal pillars.',
                'نسب الإنجاز والمهام المفتوحة في ركائز حياتك.',
              )}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => setActiveSection('life')}>
            {t('My Life', 'حياتي')}
            <ArrowRight className={cn('h-3.5 w-3.5', isAr && 'rotate-180')} />
          </Button>
        </div>

        {lifeAreas.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t(
              'No life areas yet. Create your first life area in My Life.',
              'لا توجد مجالات حياة بعد. أنشئ أول مجال في قسم حياتي.',
            )}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {lifeAreas.map((area) => {
              const analyticsRow = analytics?.lifeAreaBreakdown.find(
                (row) => row.lifeAreaId === area.id,
              );
              return (
                <div
                  key={area.id}
                  className="hayat-hover-row flex flex-col gap-2 rounded-xl border border-border bg-card p-4"
                >
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">
                      {area.icon ? `${area.icon} ` : ''}
                      {area.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {area.averageGoalProgress}%
                    </span>
                  </div>
                  <ProgressBar value={area.averageGoalProgress} label={`${area.name} progress`} />
                  <p className="text-xs text-muted-foreground">
                    {area.activeGoalCount} {t('goals', 'أهداف')} · {area.openTaskCount}{' '}
                    {t('open', 'مفتوحة')}
                    {analyticsRow
                      ? ` · ${analyticsRow.attentionSharePercent}% ${t('share', 'نصيب')}`
                      : ''}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section aria-label={t('AI Insight', 'ملاحظة المساعد الذكي')}>
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-rose/50 bg-rose/15 px-6 py-4">
          <div className="flex items-start gap-3">
            <Bot className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="space-y-0.5 text-sm">
              <p className="font-medium text-foreground">
                {t('Subtle AI Workspace Insight', 'ملاحظة هادئة من المساعد الذكي')}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                {analytics
                  ? analytics.dataQuality.isSufficient
                    ? t(
                        `14d Plan Adherence: ${analytics.summary.planAdherenceRate}% · Habit Consistency: ${analytics.summary.habitCompletionRate}%${leastAttentionArea ? ` · Lowest attention share: ${leastAttentionArea.name} (${leastAttentionArea.attentionSharePercent}%).` : '.'}`,
                        `الالتزام بالخطة (14 يوماً): ${analytics.summary.planAdherenceRate}% · انتظام العادات: ${analytics.summary.habitCompletionRate}%${leastAttentionArea ? ` · أقل مجال حظي بالاهتمام: ${leastAttentionArea.name} (${leastAttentionArea.attentionSharePercent}%).` : '.'}`,
                      )
                    : t(
                        analytics.dataQuality.warnings[0] ??
                          'Log a few days of tasks and focus sessions for sharper personal insights.',
                        'سجّل عدة أيام من المهام وجلسات التركيز للحصول على استنتاجات شخصية أدق.',
                      )
                  : t(
                      'Ask the local AI Assistant to plan your week or draft a reflection.',
                      'اطلب من المساعد الذكي تخطيط أسبوعك أو إعداد مسودة مراجعة.',
                    )}
              </p>
            </div>
          </div>
          <Button size="sm" variant="outline" onClick={() => setActiveSection('ai')}>
            {t('Ask AI Assistant', 'فتح المساعد الذكي')}
            <ArrowRight className={cn('h-3.5 w-3.5', isAr && 'rotate-180')} />
          </Button>
        </div>
      </section>
    </div>
  );
}
