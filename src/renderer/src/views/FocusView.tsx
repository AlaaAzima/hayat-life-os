import { useEffect, useState } from 'react';
import { AlertCircle, Pause, Play, Square, Timer } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useHayatStore } from '@/hooks/useHayatStore';

function formatSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, '0');
  const secs = String(safe % 60).padStart(2, '0');
  return `${mins}:${secs}`;
}

export function FocusView(): React.JSX.Element {
  const {
    focus,
    allTasks,
    busy,
    startFocusSession,
    pauseFocusSession,
    resumeFocusSession,
    stopFocusSession,
    logFocusInterruption,
  } = useHayatStore();

  const openTasks = allTasks.filter(
    (task) => task.status !== 'completed' && task.status !== 'cancelled',
  );

  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [sessionTitle, setSessionTitle] = useState('');
  const [targetMinutes, setTargetMinutes] = useState('25');
  const [interruptionKind, setInterruptionKind] = useState<'interruption' | 'distraction'>(
    'distraction',
  );
  const [interruptionReason, setInterruptionReason] = useState('');
  const [nowMs, setNowMs] = useState(() => Date.now());

  const current = focus?.currentSession ?? null;

  useEffect(() => {
    if (!current || current.status !== 'active') {
      return;
    }
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [current]);

  const elapsedSeconds = current
    ? current.accumulatedSeconds +
      (current.status === 'active'
        ? Math.max(
            0,
            Math.floor(
              (nowMs - new Date(current.lastResumedAt ?? current.startedAt).getTime()) / 1000,
            ),
          )
        : 0)
    : 0;

  async function handleStart(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const parsedTarget = Number(targetMinutes);
    const ok = await startFocusSession({
      taskId: selectedTaskId || null,
      ...(sessionTitle.trim() ? { title: sessionTitle.trim() } : {}),
      targetMinutes:
        Number.isFinite(parsedTarget) && parsedTarget > 0 ? Math.round(parsedTarget) : 25,
    });
    if (ok) {
      setNowMs(Date.now());
      setSessionTitle('');
    }
  }

  async function handleLogInterruption(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!current || !interruptionReason.trim()) {
      return;
    }
    const ok = await logFocusInterruption({
      sessionId: current.id,
      kind: interruptionKind,
      reason: interruptionReason,
    });
    if (ok) {
      setInterruptionReason('');
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Focus & Execution</h1>
          <p className="text-sm text-muted-foreground">
            Run intentional focus sessions linked to tasks, record distractions, and track actual
            duration.
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="primary">Today: {focus?.todayMinutes ?? 0}m</Badge>
          <Badge variant="outline">Sessions: {focus?.todaySessionCount ?? 0}</Badge>
          <Badge variant="outline">Interruptions: {focus?.todayInterruptionCount ?? 0}</Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-primary" />
              {current ? 'Active Session' : 'Start Focus Session'}
            </CardTitle>
            <CardDescription>
              {current
                ? `Target ${current.targetMinutes}m · Status: ${current.status}`
                : 'Select a task (optional) and session duration.'}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            {current ? (
              <>
                <div className="flex flex-col items-center justify-center rounded-xl border bg-background/50 p-6">
                  <span className="text-4xl font-semibold tracking-tight">
                    {formatSeconds(elapsedSeconds)}
                  </span>
                  <span className="mt-2 text-sm font-medium">{current.title}</span>
                  {current.taskTitle ? (
                    <span className="text-xs text-muted-foreground">Task: {current.taskTitle}</span>
                  ) : null}
                </div>

                <div className="flex flex-wrap justify-center gap-2">
                  {current.status === 'active' ? (
                    <Button
                      variant="outline"
                      disabled={busy}
                      onClick={() => void pauseFocusSession(current.id)}
                    >
                      <Pause className="h-4 w-4" />
                      Pause
                    </Button>
                  ) : (
                    <Button disabled={busy} onClick={() => void resumeFocusSession(current.id)}>
                      <Play className="h-4 w-4" />
                      Resume
                    </Button>
                  )}
                  <Button
                    disabled={busy}
                    onClick={() =>
                      void stopFocusSession({ sessionId: current.id, outcome: 'completed' })
                    }
                  >
                    <Square className="h-4 w-4" />
                    Complete
                  </Button>
                  <Button
                    variant="destructive"
                    disabled={busy}
                    onClick={() =>
                      void stopFocusSession({ sessionId: current.id, outcome: 'interrupted' })
                    }
                  >
                    Stop Early
                  </Button>
                </div>

                <form
                  onSubmit={(e) => void handleLogInterruption(e)}
                  className="flex flex-col gap-2 border-t pt-3"
                >
                  <p className="text-xs font-medium text-muted-foreground">
                    Log interruption or distraction
                  </p>
                  <Select
                    aria-label="Interruption kind"
                    value={interruptionKind}
                    onChange={(e) =>
                      setInterruptionKind(e.target.value as 'interruption' | 'distraction')
                    }
                  >
                    <option value="distraction">Distraction</option>
                    <option value="interruption">Interruption</option>
                  </Select>
                  <Input
                    aria-label="Interruption reason"
                    placeholder="What broke your focus?"
                    value={interruptionReason}
                    onChange={(e) => setInterruptionReason(e.target.value)}
                    required
                  />
                  <Button
                    type="submit"
                    size="sm"
                    variant="outline"
                    disabled={busy || !interruptionReason.trim()}
                  >
                    <AlertCircle className="h-3.5 w-3.5" />
                    Log interruption
                  </Button>
                </form>
              </>
            ) : (
              <form onSubmit={(e) => void handleStart(e)} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="focus-task" className="text-xs font-medium">
                    Link Task (optional)
                  </label>
                  <Select
                    id="focus-task"
                    value={selectedTaskId}
                    onChange={(e) => setSelectedTaskId(e.target.value)}
                  >
                    <option value="">Unlinked focus session</option>
                    {openTasks.map((task) => (
                      <option key={task.id} value={task.id}>
                        {task.title}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="focus-title" className="text-xs font-medium">
                    Session Label
                  </label>
                  <Input
                    id="focus-title"
                    placeholder="Optional custom label"
                    value={sessionTitle}
                    onChange={(e) => setSessionTitle(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="focus-duration" className="text-xs font-medium">
                    Target Minutes
                  </label>
                  <Input
                    id="focus-duration"
                    type="number"
                    min="1"
                    max="240"
                    value={targetMinutes}
                    onChange={(e) => setTargetMinutes(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={busy}>
                  <Play className="h-4 w-4" />
                  Start focus session
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-2">
          <h2 className="text-lg font-semibold">Session History ({focus?.sessions.length ?? 0})</h2>
          {!focus || focus.sessions.length === 0 ? (
            <EmptyState
              title="No focus sessions recorded yet"
              description="Start a focus timer on the left to record execution time and interruptions."
            />
          ) : (
            focus.sessions.map((session) => (
              <Card key={session.id}>
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle>{session.title}</CardTitle>
                      <CardDescription>
                        Started {session.startedAt.slice(0, 16).replace('T', ' ')} · Target{' '}
                        {session.targetMinutes}m · Actual {session.durationMinutes}m
                      </CardDescription>
                    </div>
                    <div className="flex gap-1.5">
                      <Badge variant={session.status === 'completed' ? 'success' : 'default'}>
                        {session.status}
                      </Badge>
                      {session.interruptions.length > 0 ? (
                        <Badge variant="warning">
                          {session.interruptions.length} interruption(s)
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                </CardHeader>
                {session.taskTitle || session.interruptions.length > 0 ? (
                  <CardContent className="flex flex-col gap-2 text-xs text-muted-foreground">
                    {session.taskTitle ? (
                      <span>
                        Task: <strong>{session.taskTitle}</strong> (Est{' '}
                        {session.taskEstimatedMinutes ?? '—'}m · Actual{' '}
                        {session.taskActualMinutes ?? 0}m)
                      </span>
                    ) : null}
                    {session.interruptions.map((item) => (
                      <div key={item.id} className="rounded border px-2 py-1">
                        [{item.kind}] {item.reason}
                      </div>
                    ))}
                  </CardContent>
                ) : null}
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
