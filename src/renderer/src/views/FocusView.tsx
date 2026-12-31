import { useEffect, useState } from 'react';
import { AlertCircle, Pause, Play, Square, Timer } from 'lucide-react';
import calmFocusImg from '@/assets/calm-focus.jpg';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useHayatStore } from '@/hooks/useHayatStore';
import { labelValue, tr } from '@/lib/i18n';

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
    language,
    busy,
    startFocusSession,
    pauseFocusSession,
    resumeFocusSession,
    stopFocusSession,
    logFocusInterruption,
  } = useHayatStore();

  const t = (en: string, ar: string): string => tr(language, en, ar);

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
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t('Focus & Execution', 'التركيز والتنفيذ')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              'Run intentional focus sessions linked to tasks, record distractions, and track actual duration.',
              'شغّل جلسات تركيز مرتبطة بالمهام، وسجّل المقاطعات، واحسب الوقت الفعلي بدقة.',
            )}
          </p>
        </div>
        <div className="flex gap-2">
          <Badge variant="primary">
            {t('Today', 'اليوم')}: {focus?.todayMinutes ?? 0}
            {t('m', 'د')}
          </Badge>
          <Badge variant="outline">
            {t('Sessions', 'الجلسات')}: {focus?.todaySessionCount ?? 0}
          </Badge>
          <Badge variant="outline">
            {t('Interruptions', 'المقاطعات')}: {focus?.todayInterruptionCount ?? 0}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Timer className="h-4 w-4 text-primary" />
              {current
                ? t('Active Session', 'الجلسة النشطة')
                : t('Start Focus Session', 'بدء جلسة تركيز')}
            </CardTitle>
            <CardDescription>
              {current
                ? `${t('Target', 'الهدف')} ${current.targetMinutes}${t('m', 'د')} · ${t('Status', 'الحالة')}: ${labelValue(language, current.status)}`
                : t(
                    'Select a task (optional) and session duration.',
                    'اختر مهمة (اختياري) وحدد مدة الجلسة.',
                  )}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-4">
            <div className="overflow-hidden rounded-lg border border-border bg-surface-subtle">
              <img
                src={calmFocusImg}
                alt={t('Calm botanical vase and sand hourglass', 'مزهرية هادئة وساعة رملية')}
                className="h-32 w-full object-cover"
              />
            </div>
            {current ? (
              <>
                <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-surface-subtle p-6">
                  <span className="text-4xl font-semibold tracking-tight text-foreground">
                    {formatSeconds(elapsedSeconds)}
                  </span>
                  <span className="mt-2 text-sm font-medium">{current.title}</span>
                  {current.taskTitle ? (
                    <span className="text-xs text-muted-foreground">
                      {t('Task', 'المهمة')}: {current.taskTitle}
                    </span>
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
                      {t('Pause', 'إيقاف مؤقت')}
                    </Button>
                  ) : (
                    <Button disabled={busy} onClick={() => void resumeFocusSession(current.id)}>
                      <Play className="h-4 w-4" />
                      {t('Resume', 'استئناف')}
                    </Button>
                  )}
                  <Button
                    disabled={busy}
                    sound="complete"
                    onClick={() =>
                      void stopFocusSession({ sessionId: current.id, outcome: 'completed' })
                    }
                  >
                    <Square className="h-4 w-4" />
                    {t('Complete', 'إنهاء وحفظ')}
                  </Button>
                  <Button
                    variant="destructive"
                    disabled={busy}
                    onClick={() =>
                      void stopFocusSession({ sessionId: current.id, outcome: 'interrupted' })
                    }
                  >
                    {t('Stop Early', 'إيقاف مبكر')}
                  </Button>
                </div>

                <form
                  onSubmit={(e) => void handleLogInterruption(e)}
                  className="flex flex-col gap-2 border-t pt-3"
                >
                  <p className="text-xs font-medium text-muted-foreground">
                    {t('Log interruption or distraction', 'تسجيل مقاطعة أو مشتّت')}
                  </p>
                  <Select
                    aria-label="Interruption kind"
                    value={interruptionKind}
                    onChange={(e) =>
                      setInterruptionKind(e.target.value as 'interruption' | 'distraction')
                    }
                  >
                    <option value="distraction">{t('Distraction', 'مشتّت')}</option>
                    <option value="interruption">{t('Interruption', 'مقاطعة')}</option>
                  </Select>
                  <Input
                    aria-label="Interruption reason"
                    placeholder={t('What broke your focus?', 'ما الذي شتّت تركيزك؟')}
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
                    {t('Log interruption', 'تسجيل المقاطعة')}
                  </Button>
                </form>
              </>
            ) : (
              <form onSubmit={(e) => void handleStart(e)} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="focus-task" className="text-xs font-medium">
                    {t('Link Task (optional)', 'ربط مهمة (اختياري)')}
                  </label>
                  <Select
                    id="focus-task"
                    value={selectedTaskId}
                    onChange={(e) => setSelectedTaskId(e.target.value)}
                  >
                    <option value="">{t('Unlinked focus session', 'جلسة تركيز عامة')}</option>
                    {openTasks.map((task) => (
                      <option key={task.id} value={task.id}>
                        {task.title}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="focus-title" className="text-xs font-medium">
                    {t('Session Label', 'عنوان الجلسة')}
                  </label>
                  <Input
                    id="focus-title"
                    placeholder={t('Optional custom label', 'اسم مخصص اختياري')}
                    value={sessionTitle}
                    onChange={(e) => setSessionTitle(e.target.value)}
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="focus-duration" className="text-xs font-medium">
                    {t('Target Minutes', 'المدة المستهدفة (دقائق)')}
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
                  {t('Start focus session', 'بدء جلسة التركيز')}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

        <div className="flex flex-col gap-4 lg:col-span-2">
          <h2 className="border-b border-border pb-2 text-base font-semibold">
            {t('Session History', 'سجل الجلسات')} ({focus?.sessions.length ?? 0})
          </h2>
          {!focus || focus.sessions.length === 0 ? (
            <EmptyState
              title={t('No focus sessions recorded yet', 'لم تُسجّل جلسات تركيز بعد')}
              description={t(
                'Start a focus timer on the left to record execution time and interruptions.',
                'ابدأ مؤقت التركيز لتسجيل وقت العمل الفعلي والمقاطعات.',
              )}
              illustrationSrc={calmFocusImg}
            />
          ) : (
            focus.sessions.map((session) => (
              <Card key={session.id} className="hayat-hover-row">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <CardTitle>{session.title}</CardTitle>
                      <CardDescription>
                        {t('Started', 'بدأت')} {session.startedAt.slice(0, 16).replace('T', ' ')} ·{' '}
                        {t('Target', 'المستهدف')} {session.targetMinutes}
                        {t('m', 'د')} · {t('Actual', 'الفعلي')} {session.durationMinutes}
                        {t('m', 'د')}
                      </CardDescription>
                    </div>
                    <div className="flex gap-1.5">
                      <Badge variant={session.status === 'completed' ? 'success' : 'default'}>
                        {labelValue(language, session.status)}
                      </Badge>
                      {session.interruptions.length > 0 ? (
                        <Badge variant="warning">
                          {session.interruptions.length} {t('interruption(s)', 'مقاطعة')}
                        </Badge>
                      ) : null}
                    </div>
                  </div>
                </CardHeader>
                {session.taskTitle || session.interruptions.length > 0 ? (
                  <CardContent className="flex flex-col gap-2 text-xs text-muted-foreground">
                    {session.taskTitle ? (
                      <span>
                        {t('Task', 'المهمة')}: <strong>{session.taskTitle}</strong> (
                        {t('Est', 'المقدّر')} {session.taskEstimatedMinutes ?? '—'}
                        {t('m', 'د')} · {t('Actual', 'الفعلي')} {session.taskActualMinutes ?? 0}
                        {t('m', 'د')})
                      </span>
                    ) : null}
                    {session.interruptions.map((item) => (
                      <div key={item.id} className="rounded border px-2 py-1">
                        [{labelValue(language, item.kind)}] {item.reason}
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
