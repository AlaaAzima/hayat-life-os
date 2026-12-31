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
    loading,
    setAnalyticsFilters,
  } = useHayatStore();

  const today = localToday();
  const activeAreas = lifeAreas.filter((area) => area.status === 'active');

  if (loading && !analytics) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground">Calculating analytics from local data...</p>
        </CardContent>
      </Card>
    );
  }

  if (!analytics) {
    return (
      <EmptyState
        title="Analytics unavailable"
        description="Refresh the workspace to compute analytics from your local SQLite database."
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Analytics & Insights</h1>
          <p className="text-sm text-muted-foreground">
            Real metrics computed from persisted tasks, goals, time blocks, focus sessions, and
            habits.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => void setAnalyticsFilters(addDays(today, -6), today, analyticsLifeAreaId)}
          >
            Last 7d
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void setAnalyticsFilters(addDays(today, -29), today, analyticsLifeAreaId)
            }
          >
            Last 30d
          </Button>
          <Input
            aria-label="Analytics start date"
            type="date"
            value={analyticsStartDate}
            onChange={(e) =>
              void setAnalyticsFilters(e.target.value, analyticsEndDate, analyticsLifeAreaId)
            }
            className="w-36"
          />
          <Input
            aria-label="Analytics end date"
            type="date"
            value={analyticsEndDate}
            onChange={(e) =>
              void setAnalyticsFilters(analyticsStartDate, e.target.value, analyticsLifeAreaId)
            }
            className="w-36"
          />
          <Select
            aria-label="Filter analytics by life area"
            value={analyticsLifeAreaId}
            onChange={(e) =>
              void setAnalyticsFilters(analyticsStartDate, analyticsEndDate, e.target.value)
            }
            className="w-44"
          >
            <option value="">All life areas</option>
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
                Data Sufficiency Notice ({dataQuality.activeDaysCount} active day(s),{' '}
                {dataQuality.totalRecordsCount} record(s))
              </strong>
              {dataQuality.warnings.map((warning, idx) => (
                <span key={idx}>{warning}</span>
              ))}
            </div>
          </div>
        </Alert>
      ) : null}

      <section
        aria-label="Analytics KPIs"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Planned vs. Actual Focus</CardDescription>
            <CardTitle className="text-2xl">
              {(summary.totalActualFocusMinutes / 60).toFixed(1)}h /{' '}
              {(summary.totalPlannedMinutes / 60).toFixed(1)}h
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {summary.totalFocusSessions} session(s) · {summary.totalInterruptions} interruption(s)
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Task Throughput & Overdue</CardDescription>
            <CardTitle className="text-2xl">
              {summary.tasksCompletedCount} done · {summary.overdueTasksCount} overdue
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {summary.tasksCreatedCount} created in range · {summary.totalTaskActualMinutes}m logged
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Goals & Projects Progress</CardDescription>
            <CardTitle className="text-2xl">
              {summary.averageGoalProgress}% / {summary.averageProjectProgress}%
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {summary.delayedGoalsCount} delayed goal(s) · {summary.delayedProjectsCount} delayed
            project(s)
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Habit Consistency</CardDescription>
            <CardTitle className="text-2xl">{summary.habitCompletionRate}%</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Across {habitConsistency.length} tracked habit(s)
          </CardContent>
        </Card>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Planned vs. Actual Hours
            </CardTitle>
            <CardDescription>
              Daily scheduled time-block hours compared against actual recorded focus hours.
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
                  name="Planned (h)"
                  fill="#6C63FF"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="actualHours"
                  name="Actual Focus (h)"
                  fill="#7BAE9B"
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
              Daily Habit Consistency & Completed Tasks
            </CardTitle>
            <CardDescription>
              Habit completion rate (%) and tasks completed across the selected window.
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
                  name="Habit Rate (%)"
                  stroke="#7BAE9B"
                  fill="#7BAE9B"
                  fillOpacity={0.25}
                />
                <Area
                  type="monotone"
                  dataKey="completedTasks"
                  name="Tasks Done"
                  stroke="#6C63FF"
                  fill="#6C63FF"
                  fillOpacity={0.2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Time & Attention Across Life Areas</CardTitle>
            <CardDescription>
              Planned and focus minutes distributed by life area alongside importance weights.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {lifeAreaBreakdown.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No life areas available in this filter.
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
                        name="Planned (m)"
                        fill="#E8B56A"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="focusMinutes"
                        name="Focus (m)"
                        fill="#6C63FF"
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
                          {area.name} (Weight {area.importanceWeight})
                        </span>
                        <span className="text-muted-foreground">
                          {area.attentionSharePercent}% share · {area.completedTasks} done ·{' '}
                          {area.averageGoalProgress}% goal avg
                        </span>
                      </div>
                      <ProgressBar
                        value={area.attentionSharePercent}
                        label={`${area.name} attention share`}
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
            <CardTitle>Monthly Growth Report ({monthlyReport.monthLabel})</CardTitle>
            <CardDescription>
              Summary of verified monthly output across tasks, milestones, focus, and habits.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">Completed Tasks</dt>
                <dd className="text-xl font-semibold">{monthlyReport.completedTasks}</dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">Completed Milestones</dt>
                <dd className="text-xl font-semibold">{monthlyReport.completedMilestones}</dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">Focus Hours</dt>
                <dd className="text-xl font-semibold">{monthlyReport.focusHours}h</dd>
              </div>
              <div className="rounded-lg border p-3">
                <dt className="text-xs text-muted-foreground">Habit Check-ins</dt>
                <dd className="text-xl font-semibold">{monthlyReport.habitCheckIns}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2 text-xs">
              {monthlyReport.topLifeAreaName ? (
                <Badge variant="success">Most active: {monthlyReport.topLifeAreaName}</Badge>
              ) : null}
              {monthlyReport.attentionNeededAreaName ? (
                <Badge variant="warning">
                  Needs attention: {monthlyReport.attentionNeededAreaName}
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
              Goal & Project Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {goalProgress.length === 0 && projectProgress.length === 0 ? (
              <p className="text-sm text-muted-foreground">No goals or projects in this filter.</p>
            ) : (
              <>
                {goalProgress.slice(0, 5).map((goal) => (
                  <div key={goal.id} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{goal.title}</span>
                      <div className="flex items-center gap-1">
                        {goal.isDelayed ? <Badge variant="destructive">Delayed</Badge> : null}
                        <span>{goal.progress}%</span>
                      </div>
                    </div>
                    <ProgressBar value={goal.progress} label={`${goal.title} progress`} />
                  </div>
                ))}
                {projectProgress.slice(0, 5).map((project) => (
                  <div key={project.id} className="space-y-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">Project: {project.title}</span>
                      <span>
                        {project.completedTasks}/{project.totalTasks} ({project.progress}%)
                      </span>
                    </div>
                    <ProgressBar value={project.progress} label={`${project.title} progress`} />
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
              Overdue Tasks & Habit Consistency
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-2 text-xs">
              <Badge variant="destructive">Total overdue: {overdueStats.totalOverdue}</Badge>
              <Badge variant="outline">Urgent: {overdueStats.byPriority.urgent}</Badge>
              <Badge variant="outline">High: {overdueStats.byPriority.high}</Badge>
              <Badge variant="outline">Medium: {overdueStats.byPriority.medium}</Badge>
              <Badge variant="outline">Low: {overdueStats.byPriority.low}</Badge>
            </div>
            {overdueStats.topOverdue.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between rounded-md border p-2 text-xs"
              >
                <span>{task.title}</span>
                <span className="text-muted-foreground">
                  {task.dueDate} · {task.priority}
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
                      {h.completedCount}/{h.scheduledCount} ({h.completionRate}%) · Streak{' '}
                      {h.currentStreak}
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
          <CardTitle>Screen Time Trends (FR-161)</CardTitle>
          <CardDescription>
            Total: {screenTimeSummary.totalMinutes}m ({screenTimeSummary.recordedMinutes}m recorded,{' '}
            {screenTimeSummary.estimatedMinutes}m estimated · Manual:{' '}
            {screenTimeSummary.manualMinutes}m, Imported: {screenTimeSummary.importedMinutes}m ·
            Phone-free: {screenTimeSummary.phoneFreeMinutes}m)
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
                  name="Screen Time (m)"
                  fill="#E8B56A"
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
