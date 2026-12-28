import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Compass,
  FolderKanban,
  Inbox,
  Target,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { ProgressBar } from '@/components/ui/progress';
import { useHayatStore } from '@/hooks/useHayatStore';

export function CommandCenterView(): React.JSX.Element {
  const { overview, loading, setActiveSection, setTaskView, updateTask } = useHayatStore();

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

  const { counts, lifeAreas, activeGoals, activeProjects, overdueTasks, upcomingTasks } = overview;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Command Center</h1>
          <p className="text-sm text-muted-foreground">
            Unified overview of your life areas, goals, projects, and active tasks.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setActiveSection('life')}>
            Manage Life Areas
          </Button>
          <Button size="sm" onClick={() => setActiveSection('tasks')}>
            Open Tasks & Inbox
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
              <Compass className="h-4 w-4 text-primary" />
              Active Life Areas
            </CardDescription>
            <CardTitle className="text-2xl">{counts.activeLifeAreas}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {counts.activeGoals} active goals · {counts.delayedGoals} delayed
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <FolderKanban className="h-4 w-4 text-primary" />
              Active Projects
            </CardDescription>
            <CardTitle className="text-2xl">{counts.activeProjects}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Connected to your goal milestones
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <Inbox className="h-4 w-4 text-primary" />
              Smart Inbox
            </CardDescription>
            <CardTitle className="text-2xl">{counts.inboxTasks}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {counts.openTasks} total open tasks
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              Overdue Tasks
            </CardDescription>
            <CardTitle className="text-2xl">{counts.overdueTasks}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            {counts.completedTasks} tasks completed
          </CardContent>
        </Card>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Life Areas Snapshot</CardTitle>
              <CardDescription>Progress and open workload across your life areas.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('life')}>
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {lifeAreas.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No life areas yet. Create your first life area in My Life to organize goals and
                tasks.
              </p>
            ) : (
              lifeAreas.map((area) => (
                <div key={area.id} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">
                      {area.icon ? `${area.icon} ` : ''}
                      {area.name}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {area.activeGoalCount} goals · {area.openTaskCount} open ·{' '}
                      {area.averageGoalProgress}%
                    </span>
                  </div>
                  <ProgressBar value={area.averageGoalProgress} label={`${area.name} progress`} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Goals & Projects in Motion</CardTitle>
              <CardDescription>Active targets and delivery checkpoints.</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => setActiveSection('goals')}>
              Manage
              <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {activeGoals.length === 0 && activeProjects.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No active goals or projects yet. Head to Goals & Projects to break down your
                priorities.
              </p>
            ) : (
              <>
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
                    <div className="flex flex-col">
                      <span className="font-medium">{project.title}</span>
                      <span className="text-xs text-muted-foreground">
                        {project.completedTasks}/{project.totalTasks} tasks completed
                      </span>
                    </div>
                    <Badge variant={project.isDelayed ? 'destructive' : 'primary'}>
                      {project.progress}%
                    </Badge>
                  </div>
                ))}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Overdue Attention</CardTitle>
              <CardDescription>
                Tasks past their due date requiring action or rescheduling.
              </CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setTaskView('overdue');
                setActiveSection('tasks');
              }}
            >
              Open Overdue
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {overdueTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">No overdue tasks.</p>
            ) : (
              overdueTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{task.title}</p>
                    <p className="text-xs text-muted-foreground">Due {task.dueDate}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => void updateTask({ id: task.id, status: 'completed' })}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Complete
                  </Button>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Upcoming Tasks</CardTitle>
              <CardDescription>Next scheduled due dates from your task list.</CardDescription>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setTaskView('upcoming');
                setActiveSection('tasks');
              }}
            >
              Open Upcoming
            </Button>
          </CardHeader>
          <CardContent className="flex flex-col gap-2">
            {upcomingTasks.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No upcoming dated tasks. Add due dates in Tasks & Inbox.
              </p>
            ) : (
              upcomingTasks.map((task) => (
                <div
                  key={task.id}
                  className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                >
                  <div>
                    <p className="font-medium">{task.title}</p>
                    <p className="text-xs text-muted-foreground">
                      Due {task.dueDate}
                      {task.lifeAreaName ? ` · ${task.lifeAreaName}` : ''}
                    </p>
                  </div>
                  <Badge variant="outline">{task.priority}</Badge>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
