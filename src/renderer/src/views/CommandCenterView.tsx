import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Compass,
  Flame,
  Inbox,
  Target,
  Timer,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ProgressBar } from '@/components/ui/progress';
import { useHayatStore } from '@/hooks/useHayatStore';

export function CommandCenterView(): React.JSX.Element {
  const { overview, analytics, loading, setActiveSection, setTaskView, updateTask, logHabit } =
    useHayatStore();

  if (loading && !overview) {
    return (
      <Card>
        <CardContent className="p-6">
          <p className="text-sm text-muted-foreground">Loading your HAYAT overview...</p>
        </CardContent>
      </Card>
    );
  }

  if (!overview) {
    return (
      <EmptyState
        title="Overview unavailable"
        description="Refresh the workspace to load your local life operating system data."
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
    todayTimeBlocks,
    todayHabits,
    activeFocusSession,
  } = overview;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Command Center</h1>
          <p className="text-sm text-muted-foreground">
            Unified overview for {todayDate} across life areas, schedule, focus, and habits.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setActiveSection('analytics')}>
            <BarChart3 className="h-4 w-4" />
            Analytics
          </Button>
          <Button variant="outline" size="sm" onClick={() => setActiveSection('planner')}>
            Open Planner
          </Button>
          <Button size="sm" onClick={() => setActiveSection('focus')}>
            <Timer className="h-4 w-4" />
            {activeFocusSession ? 'Resume Focus' : 'Start Focus'}
          </Button>
        </div>
      </div>

      <section
        aria-label="Key metrics"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-primary" />
              Today Planned / Available
            </CardDescription>
            <CardTitle className="text-2xl">
              {counts.todayPlannedMinutes}m / {counts.todayAvailableMinutes}m
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {todayTimeBlocks.length} time block(s) scheduled
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-primary" />
              Today Focus Time
            </CardDescription>
            <CardTitle className="text-2xl">{counts.todayFocusMinutes}m</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {activeFocusSession ? `Active: ${activeFocusSession.title}` : 'No active timer'}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Flame className="h-4 w-4 text-primary" />
              Today Habits
            </CardDescription>
            <CardTitle className="text-2xl">
              {counts.todayHabitsCompleted} / {counts.todayHabitsScheduled}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {counts.activeLifeAreas} active life areas
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              {counts.overdueTasks > 0 ? (
                <AlertTriangle className="h-4 w-4 text-destructive" />
              ) : (
                <Inbox className="h-4 w-4 text-primary" />
              )}
              Inbox / Overdue
            </CardDescription>
            <CardTitle className="text-2xl">
              {counts.inboxTasks} / {counts.overdueTasks}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {counts.openTasks} open · {counts.completedTasks} completed
          </CardContent>
        </Card>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Today&apos;s Timeline</CardTitle>
              <CardDescription>Planned time blocks for {todayDate}.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('planner')}>
              Planner
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {todayTimeBlocks.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No time blocks scheduled today. Open Planner to schedule your day.
              </p>
            ) : (
              todayTimeBlocks.map((block) => (
                <div
                  key={block.id}
                  className="flex items-center justify-between rounded-lg border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{block.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {block.startAt.slice(11)} – {block.endAt.slice(11)} ({block.durationMinutes}m)
                    </p>
                  </div>
                  <Badge variant={block.status === 'completed' ? 'success' : 'outline'}>
                    {block.status}
                  </Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Today&apos;s Habits</CardTitle>
              <CardDescription>Check off scheduled daily commitments.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('habits')}>
              Habits
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {todayHabits.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No habits scheduled today. Create habits in Habits & Routines.
              </p>
            ) : (
              todayHabits.map((habit) => (
                <div
                  key={habit.id}
                  className="flex items-center justify-between rounded-lg border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{habit.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Streak {habit.currentStreak} · Rate {habit.completionRate}%
                    </p>
                  </div>
                  <Button
                    size="sm"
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
                    {habit.todayCompleted ? 'Done' : 'Check'}
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Compass className="h-4 w-4 text-primary" />
                Life Areas Snapshot
              </CardTitle>
              <CardDescription>Progress and open workload across your life areas.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('life')}>
              My Life
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {lifeAreas.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No life areas yet. Create your first life area in My Life.
              </p>
            ) : (
              <>
                {lifeAreas.map((area) => {
                  const analyticsRow = analytics?.lifeAreaBreakdown.find(
                    (row) => row.lifeAreaId === area.id,
                  );
                  return (
                    <div key={area.id} className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <span className="font-medium">
                          {area.icon ? `${area.icon} ` : ''}
                          {area.name}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {area.activeGoalCount} goals · {area.openTaskCount} open ·{' '}
                          {area.averageGoalProgress}%
                          {analyticsRow ? ` · ${analyticsRow.attentionSharePercent}% share` : ''}
                        </span>
                      </div>
                      <ProgressBar
                        value={area.averageGoalProgress}
                        label={`${area.name} progress`}
                      />
                    </div>
                  );
                })}
                {analytics ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3 text-xs text-muted-foreground">
                    <span>
                      14d Plan Adherence: {analytics.summary.planAdherenceRate}% · Habit
                      Consistency: {analytics.summary.habitCompletionRate}%
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setActiveSection('analytics')}
                    >
                      View Full Insights
                    </Button>
                  </div>
                ) : null}
              </>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Goals, Projects & Overdue</CardTitle>
              <CardDescription>Active targets and overdue attention items.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('goals')}>
              Manage
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {activeGoals.slice(0, 3).map((goal) => (
              <div
                key={goal.id}
                className="flex flex-col gap-1.5 rounded-lg border bg-background/50 p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-sm font-medium">
                    <Target className="h-3.5 w-3.5 text-primary" />
                    {goal.title}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {goal.isDelayed ? <Badge variant="destructive">Delayed</Badge> : null}
                    <Badge variant="outline">{goal.lifeAreaName}</Badge>
                  </div>
                </div>
                <ProgressBar value={goal.progress} label={`${goal.title} progress`} />
              </div>
            ))}
            {activeProjects.slice(0, 2).map((project) => (
              <div
                key={project.id}
                className="flex items-center justify-between rounded-lg border bg-background/50 p-3 text-sm"
              >
                <span>{project.title}</span>
                <Badge variant={project.isDelayed ? 'destructive' : 'primary'}>
                  {project.progress}%
                </Badge>
              </div>
            ))}
            {overdueTasks.slice(0, 2).map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-destructive/40 p-3 text-sm"
              >
                <div>
                  <p className="font-medium">{task.title}</p>
                  <p className="text-xs text-muted-foreground">Overdue · Due {task.dueDate}</p>
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void updateTask({ id: task.id, status: 'completed' })}
                  >
                    Complete
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setTaskView('overdue');
                      setActiveSection('tasks');
                    }}
                  >
                    View
                  </Button>
                </div>
              </div>
            ))}
            {activeGoals.length === 0 &&
            activeProjects.length === 0 &&
            overdueTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No active goals, projects, or overdue tasks yet.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
