import { AlertTriangle, BarChart3, CheckCircle2, Info, Target, TrendingUp } from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { ProgressBar } from '@/components/ui/progress';
import { Select } from '@/components/ui/select';
import { useHayatStore } from '@/hooks/useHayatStore';
import { labelValue, tr } from '@/lib/i18n';

function localToday(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function addDays(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

export function AnalyticsView(): React.JSX.Element {
  const {
    analytics,
    lifeAreas,
    analyticsStartDate,
    analyticsEndDate,
    analyticsLifeAreaId,
    language,
    loading,
    setAnalyticsFilters,
  } = useHayatStore();

  const t = (en: string, ar: string): string => tr(language, en, ar);

  const today = localToday();
  const activeAreas = lifeAreas.filter((area) => area.status === 'active');

  if (loading && !analytics) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground">
            {t(
              'Calculating analytics from local data...',
              'جارٍ حساب التحليلات من بياناتك المحلية...',
            )}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (!analytics) {
    return (
      <EmptyState
        title={t('Analytics unavailable', 'التحليلات غير متوفرة حالياً')}
        description={t(
          'Refresh the workspace to compute analytics from your local SQLite database.',
          'أعد تحديث مساحة العمل لحساب التحليلات من قاعدة البيانات المحلية.',
        )}
      />
    );
  }

  const {
    dataQuality,
    summary,
    dailySeries,
    lifeAreaBreakdown,
    goalProgress,
    projectProgress,
    habitConsistency,
    overdueStats,
    monthlyReport,
    screenTimeSummary,
  } = analytics;

  const hoursSeries = dailySeries.map((point) => ({
    date: point.date.slice(5),
    plannedHours: Number((point.plannedMinutes / 60).toFixed(2)),
    actualHours: Number((point.actualFocusMinutes / 60).toFixed(2)),
    completedTasks: point.completedTasks,
    habitRate:
      point.scheduledHabits > 0
        ? Math.round((point.completedHabits / point.scheduledHabits) * 100)
        : 0,
  }));

  const areaChartData = lifeAreaBreakdown.map((row) => ({
    name: row.name,
    focusMinutes: row.focusMinutes,
    plannedMinutes: row.plannedMinutes,
    attentionShare: row.attentionSharePercent,
  }));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t('Analytics & Insights', 'التحليلات والإحصائيات')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              'Real metrics computed from persisted tasks, goals, time blocks, focus sessions, and habits.',
              'مؤشرات حقيقية محسوبة مباشرة من مهامك، وأهدافك، وكتل وقتك، وجلسات تركيزك، وعاداتك المحفوظة.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => void setAnalyticsFilters(addDays(today, -6), today, analyticsLifeAreaId)}
          >
            {t('Last 7d', 'آخر 7 أيام')}
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void setAnalyticsFilters(addDays(today, -29), today, analyticsLifeAreaId)
            }
          >
            {t('Last 30d', 'آخر 30 يوماً')}
          </Button>
          <Input
            aria-label={t('Analytics start date', 'تاريخ بداية التحليلات')}
            type="date"
            value={analyticsStartDate}
            onChange={(e) =>
              void setAnalyticsFilters(e.target.value, analyticsEndDate, analyticsLifeAreaId)
            }
            className="w-36"
          />
          <Input
            aria-label={t('Analytics end date', 'تاريخ نهاية التحليلات')}
            type="date"
            value={analyticsEndDate}
            onChange={(e) =>
              void setAnalyticsFilters(analyticsStartDate, e.target.value, analyticsLifeAreaId)
            }
            className="w-36"
          />
          <Select
            aria-label={t('Filter analytics by life area', 'تصفية التحليلات حسب مجال الحياة')}
            value={analyticsLifeAreaId}
            onChange={(e) =>
              void setAnalyticsFilters(analyticsStartDate, analyticsEndDate, e.target.value)
            }
            className="w-44"
          >
            <option value="">{t('All life areas', 'كل مجالات الحياة')}</option>
            {activeAreas.map((area) => (
              <option key={area.id} value={area.id}>
                {area.name}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {!dataQuality.isSufficient || dataQuality.warnings.length > 0 ? (
        <Alert>
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="flex flex-col gap-1 text-xs">
              <strong>
                {t('Data Sufficiency Notice', 'تنبيه كفاية البيانات')} (
                {dataQuality.activeDaysCount} {t('active day(s)', 'أيام نشطة')},{' '}
                {dataQuality.totalRecordsCount} {t('record(s)', 'سجل')})
              </strong>
              {dataQuality.warnings.map((warning, idx) => (
                <span key={idx}>{warning}</span>
              ))}
            </div>
          </div>
        </Alert>
      ) : null}

      <section
        aria-label={t('Analytics KPIs', 'مؤشرات الأداء الرئيسية')}
        className="grid grid-cols-1 gap-6 rounded-xl border border-border bg-card p-6 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <p className="text-xs text-muted-foreground">
            {t('Planned vs. Actual Focus', 'المخطط مقابل التركيز الفعلي')}
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {(summary.totalActualFocusMinutes / 60).toFixed(1)}
            {t('h', ' س')} / {(summary.totalPlannedMinutes / 60).toFixed(1)}
            {t('h', ' س')}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {summary.totalFocusSessions} {t('session(s)', 'جلسة')} · {summary.totalInterruptions}{' '}
            {t('interruption(s)', 'مقاطعة')}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            {t('Task Throughput & Overdue', 'إنجاز المهام والمتأخرات')}
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {summary.tasksCompletedCount} {t('done', 'منجزة')} · {summary.overdueTasksCount}{' '}
            {t('overdue', 'متأخرة')}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {summary.tasksCreatedCount} {t('created in range', 'مهمة أُنشئت بالفترة')} ·{' '}
            {summary.totalTaskActualMinutes}
            {t('m logged', ' د مسجّلة')}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            {t('Goals & Projects Progress', 'تقدم الأهداف والمشاريع')}
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {summary.averageGoalProgress}% / {summary.averageProjectProgress}%
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {summary.delayedGoalsCount} {t('delayed goal(s)', 'هدف متأخر')} ·{' '}
            {summary.delayedProjectsCount} {t('delayed project(s)', 'مشروع متأخر')}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            {t('Habit Consistency', 'انتظام العادات')}
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {summary.habitCompletionRate}%
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t('Across', 'عبر')} {habitConsistency.length} {t('tracked habit(s)', 'عادة متابعة')}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              {t('Planned vs. Actual Hours', 'الساعات المخططة مقابل الفعلية')}
            </CardTitle>
            <CardDescription>
              {t(
                'Daily scheduled time-block hours compared against actual recorded focus hours.',
                'مقارنة ساعات التخطيط اليومي المجدولة مع ساعات التركيز المسجّلة فعلياً.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={200}>
              <BarChart data={hoursSeries}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="plannedHours"
                  name={t('Planned (h)', 'المخطط (س)')}
                  fill="#9B8B78"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="actualHours"
                  name={t('Actual Focus (h)', 'التركيز الفعلي (س)')}
                  fill="#A6B5A0"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              {t(
                'Daily Habit Consistency & Completed Tasks',
                'الالتزام اليومي بالعادات والمهام المنجزة',
              )}
            </CardTitle>
            <CardDescription>
              {t(
                'Habit completion rate (%) and tasks completed across the selected window.',
                'نسبة إتمام العادات (%) وعدد المهام المنجزة خلال الفترة المختارة.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={200}>
              <AreaChart data={hoursSeries}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="habitRate"
                  name={t('Habit Rate (%)', 'معدل العادات (%)')}
                  stroke="#A6B5A0"
                  fill="#A6B5A0"
                  fillOpacity={0.28}
                />
                <Area
                  type="monotone"
                  dataKey="completedTasks"
                  name={t('Tasks Done', 'المهام المنجزة')}
                  stroke="#9B8B78"
                  fill="#D7B9AE"
                  fillOpacity={0.25}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              {t('Time & Attention Across Life Areas', 'توزيع الوقت والانتباه عبر مجالات الحياة')}
            </CardTitle>
            <CardDescription>
              {t(
                'Planned and focus minutes distributed by life area alongside importance weights.',
                'توزيع دقائق التخطيط والتركيز حسب مجال الحياة مع وزن الأهمية لكل مجال.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {lifeAreaBreakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t(
                  'No life areas available in this filter.',
                  'لا توجد مجالات حياة ضمن هذا التصفية.',
                )}
              </p>
            ) : (
              <>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={180}>
                    <BarChart data={areaChartData}>
                      <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Legend />
                      <Bar
                        dataKey="plannedMinutes"
                        name={t('Planned (m)', 'المخطط (د)')}
                        fill="#D7B9AE"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="focusMinutes"
                        name={t('Focus (m)', 'التركيز (د)')}
                        fill="#9B8B78"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2">
                  {lifeAreaBreakdown.map((area) => (
                    <div key={area.lifeAreaId} className="space-y-1 text-xs">
                      <div className="flex justify-between">
                        <span className="font-medium">
                          {area.name} ({t('Weight', 'الأهمية')} {area.importanceWeight})
                        </span>
                        <span className="text-muted-foreground">
                          {area.attentionSharePercent}% {t('share', 'حصة')} · {area.completedTasks}{' '}
                          {t('done', 'منجزة')} · {area.averageGoalProgress}%{' '}
                          {t('goal avg', 'متوسط الأهداف')}
                        </span>
                      </div>
                      <ProgressBar
                        value={area.attentionSharePercent}
                        label={`${area.name} ${t('attention share', 'نسبة الاهتمام')}`}
                      />
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {t('Monthly Growth Report', 'تقرير النمو الشهري')} ({monthlyReport.monthLabel})
            </CardTitle>
            <CardDescription>
              {t(
                'Summary of verified monthly output across tasks, milestones, focus, and habits.',
                'ملخص الإنتاجية الشهرية الموثّقة عبر المهام، والمعالم، والتركيز، والعادات.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">
                  {t('Completed Tasks', 'المهام المنجزة')}
                </dt>
                <dd className="text-xl font-semibold">{monthlyReport.completedTasks}</dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">
                  {t('Completed Milestones', 'المعالم المنجزة')}
                </dt>
                <dd className="text-xl font-semibold">{monthlyReport.completedMilestones}</dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">
                  {t('Focus Hours', 'ساعات التركيز')}
                </dt>
                <dd className="text-xl font-semibold">
                  {monthlyReport.focusHours}
                  {t('h', ' س')}
                </dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">
                  {t('Habit Check-ins', 'تسجيلات العادات')}
                </dt>
                <dd className="text-xl font-semibold">{monthlyReport.habitCheckIns}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2 text-xs">
              {monthlyReport.topLifeAreaName ? (
                <Badge variant="success">
                  {t('Most active:', 'الأكثر نشاطاً:')} {monthlyReport.topLifeAreaName}
                </Badge>
              ) : null}
              {monthlyReport.attentionNeededAreaName ? (
                <Badge variant="warning">
                  {t('Needs attention:', 'يحتاج عناية:')} {monthlyReport.attentionNeededAreaName}
                </Badge>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-4 w-4 text-primary" />
              {t('Goal & Project Progress', 'تقدم الأهداف والمشاريع')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {goalProgress.length === 0 && projectProgress.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t(
                  'No goals or projects in this filter.',
                  'لا توجد أهداف أو مشاريع ضمن هذا التصفية.',
                )}
              </p>
            ) : (
              <>
                {goalProgress.slice(0, 5).map((goal) => (
                  <div key={goal.id} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{goal.title}</span>
                      <div className="flex items-center gap-1">
                        {goal.isDelayed ? (
                          <Badge variant="destructive">{t('Delayed', 'متأخر')}</Badge>
                        ) : null}
                        <span>{goal.progress}%</span>
                      </div>
                    </div>
                    <ProgressBar value={goal.progress} label={`${goal.title}`} />
                  </div>
                ))}
                {projectProgress.slice(0, 5).map((project) => (
                  <div key={project.id} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">
                        {t('Project:', 'مشروع:')} {project.title}
                      </span>
                      <span>
                        {project.completedTasks}/{project.totalTasks} ({project.progress}%)
                      </span>
                    </div>
                    <ProgressBar value={project.progress} label={`${project.title}`} />
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              {t('Overdue Tasks & Habit Consistency', 'المهام المتأخرة وانتظام العادات')}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="destructive">
                {t('Total overdue:', 'إجمالي المتأخر:')} {overdueStats.totalOverdue}
              </Badge>
              <Badge variant="outline">
                {t('Urgent:', 'عاجل:')} {overdueStats.byPriority.urgent}
              </Badge>
              <Badge variant="outline">
                {t('High:', 'عالٍ:')} {overdueStats.byPriority.high}
              </Badge>
              <Badge variant="outline">
                {t('Medium:', 'متوسط:')} {overdueStats.byPriority.medium}
              </Badge>
              <Badge variant="outline">
                {t('Low:', 'منخفض:')} {overdueStats.byPriority.low}
              </Badge>
            </div>
            {overdueStats.topOverdue.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between rounded-md border p-2 text-xs"
              >
                <span>{task.title}</span>
                <span className="text-muted-foreground">
                  {task.dueDate} · {labelValue(language, task.priority)}
                </span>
              </div>
            ))}
            {habitConsistency.length > 0 ? (
              <div className="space-y-2 border-t pt-3">
                {habitConsistency.map((h) => (
                  <div key={h.id} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                      {h.name}
                    </span>
                    <span className="text-muted-foreground">
                      {h.completedCount}/{h.scheduledCount} ({h.completionRate}%) ·{' '}
                      {t('Streak', 'السلسلة')} {h.currentStreak}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('Screen Time Trends (FR-161)', 'اتجاهات وقت الشاشة (FR-161)')}</CardTitle>
          <CardDescription>
            {t('Total:', 'الإجمالي:')} {screenTimeSummary.totalMinutes}
            {t('m', ' د')} ({screenTimeSummary.recordedMinutes}
            {t('m recorded,', ' د مسجّل،')} {screenTimeSummary.estimatedMinutes}
            {t('m estimated', ' د تقديري')} · {t('Manual:', 'يدوي:')}{' '}
            {screenTimeSummary.manualMinutes}
            {t('m', ' د')}, {t('Imported:', 'مستورد:')} {screenTimeSummary.importedMinutes}
            {t('m', ' د')} · {t('Phone-free:', 'بدون هاتف:')} {screenTimeSummary.phoneFreeMinutes}
            {t('m', ' د')})
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={180}>
              <BarChart data={dailySeries}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar
                  dataKey="screenTimeMinutes"
                  name={t('Screen Time (m)', 'وقت الشاشة (د)')}
                  fill="#D7B9AE"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
