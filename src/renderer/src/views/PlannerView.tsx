import { useState } from 'react';
import { AlertTriangle, Calendar, Check, Clock, Plus, Sparkles, Trash2, X } from 'lucide-react';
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

const WEEKDAY_NAMES_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const WEEKDAY_NAMES_AR = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
] as const;

export function PlannerView(): React.JSX.Element {
  const {
    planner,
    planProposal,
    allTasks,
    plannerStartDate,
    plannerDays,
    language,
    busy,
    setPlannerWindow,
    setAvailabilityRule,
    createCalendarEvent,
    deleteCalendarEvent,
    createTimeBlock,
    updateTimeBlock,
    deleteTimeBlock,
    generatePlanProposal,
    applyPlanProposal,
    clearPlanProposal,
  } = useHayatStore();

  const t = (en: string, ar: string): string => tr(language, en, ar);
  const weekdayNames = language === 'ar' ? WEEKDAY_NAMES_AR : WEEKDAY_NAMES_EN;

  const openTasks = allTasks.filter(
    (task) => task.status !== 'completed' && task.status !== 'cancelled',
  );

  const [blockTitle, setBlockTitle] = useState('');
  const [blockTaskId, setBlockTaskId] = useState('');
  const [blockDate, setBlockDate] = useState(plannerStartDate);
  const [blockStartTime, setBlockStartTime] = useState('09:00');
  const [blockEndTime, setBlockEndTime] = useState('10:00');

  const [eventTitle, setEventTitle] = useState('');
  const [eventDate, setEventDate] = useState(plannerStartDate);
  const [eventStartTime, setEventStartTime] = useState('12:00');
  const [eventEndTime, setEventEndTime] = useState('13:00');

  async function handleCreateBlock(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const ok = await createTimeBlock({
      taskId: blockTaskId || null,
      title: blockTitle,
      startAt: `${blockDate}T${blockStartTime}`,
      endAt: `${blockDate}T${blockEndTime}`,
    });
    if (ok) {
      setBlockTitle('');
      setBlockTaskId('');
    }
  }

  async function handleCreateEvent(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const ok = await createCalendarEvent({
      title: eventTitle,
      startAt: `${eventDate}T${eventStartTime}`,
      endAt: `${eventDate}T${eventEndTime}`,
      isFixed: true,
    });
    if (ok) {
      setEventTitle('');
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t('Daily & Weekly Planner', 'المخطط اليومي والأسبوعي')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              'Schedule time blocks inside your availability, detect conflicts, and monitor workload capacity.',
              'نظّم كتل الوقت ضمن ساعات توافرك، واكتشف التعارضات وضغط العمل مبكراً.',
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            aria-label="Planner start date"
            type="date"
            value={plannerStartDate}
            onChange={(e) => void setPlannerWindow(e.target.value, plannerDays)}
            className="w-40"
          />
          <Button
            size="sm"
            variant={plannerDays === 1 ? 'default' : 'outline'}
            onClick={() => void setPlannerWindow(plannerStartDate, 1)}
          >
            {t('Day', 'يوم')}
          </Button>
          <Button
            size="sm"
            variant={plannerDays === 7 ? 'default' : 'outline'}
            onClick={() => void setPlannerWindow(plannerStartDate, 7)}
          >
            {t('Week', 'أسبوع')}
          </Button>
          <Button size="sm" disabled={busy} onClick={() => void generatePlanProposal()}>
            <Sparkles className="h-4 w-4" />
            {t('Suggest Schedule', 'اقتراح جدول')}
          </Button>
        </div>
      </div>

      {planner?.isOverloaded ? (
        <Alert variant="destructive">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>
              {t(
                `Workload exceeds available time on one or more days (${planner.totalPlannedMinutes}m planned vs ${planner.totalAvailableMinutes}m available).`,
                `العبء المخطط يتجاوز الوقت المتاح في يوم أو أكثر (${planner.totalPlannedMinutes}د مخطط مقابل ${planner.totalAvailableMinutes}د متاح).`,
              )}
            </span>
          </div>
        </Alert>
      ) : null}

      {planner && planner.conflicts.length > 0 ? (
        <Alert variant="destructive">
          <div className="flex flex-col gap-1">
            <strong>
              {t('Scheduling conflicts detected', 'تم اكتشاف تعارضات في الجدول')} (
              {planner.conflicts.length}):
            </strong>
            {planner.conflicts.map((conflict, idx) => (
              <span key={`${conflict.sourceId}-${conflict.targetId}-${idx}`} className="text-xs">
                {conflict.sourceTitle} {t('overlaps', 'يتداخل مع')} {conflict.targetTitle} (
                {conflict.startAt} – {conflict.endAt})
              </span>
            ))}
          </div>
        </Alert>
      ) : null}

      {planProposal ? (
        <Card className="border-primary/40">
          <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle>
                {t('Proposed Schedule', 'الجدول المقترح')} ({planProposal.startDate}{' '}
                {t('to', 'إلى')} {planProposal.endDate})
              </CardTitle>
              <CardDescription>
                {t(
                  `Review proposed blocks before saving (${planProposal.totalProposedMinutes}m scheduled, ${planProposal.remainingCapacityMinutes}m free capacity remaining).`,
                  `راجع الكتل المقترحة قبل الحفظ (${planProposal.totalProposedMinutes}د مجدولة، يتبقى ${planProposal.remainingCapacityMinutes}د متاحة).`,
                )}
              </CardDescription>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={clearPlanProposal}>
                <X className="h-4 w-4" />
                {t('Reject', 'رفض')}
              </Button>
              <Button
                size="sm"
                sound="complete"
                disabled={busy || planProposal.proposedBlocks.length === 0}
                onClick={() => void applyPlanProposal()}
              >
                <Check className="h-4 w-4" />
                {t('Approve & Apply', 'موافقة وتطبيق')}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {planProposal.warnings.map((warning, i) => (
              <Alert key={i} variant="destructive">
                {warning}
              </Alert>
            ))}
            {planProposal.proposedBlocks.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {t(
                  'No tasks could be placed into the remaining free slots.',
                  'تعذّر تسكين مهام في الفترات المتاحة المتبقية.',
                )}
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {planProposal.proposedBlocks.map((block) => (
                  <div
                    key={`${block.taskId}-${block.startAt}`}
                    className="flex items-center justify-between rounded-lg border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{block.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {block.startAt} → {block.endAt.slice(11)} ({block.durationMinutes}
                        {t('m', 'د')})
                      </p>
                    </div>
                    <Badge variant="primary">{labelValue(language, block.priority)}</Badge>
                  </div>
                ))}
              </div>
            )}
            {planProposal.unscheduledTasks.length > 0 ? (
              <div className="rounded-lg border bg-surface-subtle p-3 text-xs">
                <p className="font-medium">
                  {t('Left unscheduled', 'مهام لم تُجدول')} ({planProposal.unscheduledTasks.length}):
                </p>
                <ul className="mt-1 list-disc ps-4 text-muted-foreground">
                  {planProposal.unscheduledTasks.map((u) => (
                    <li key={u.taskId}>
                      {u.title} ({u.estimatedMinutes}
                      {t('m', 'د')}) — {u.reason}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>{t('Schedule Time Block', 'جدولة كتلة وقت')}</CardTitle>
              <CardDescription>
                {t(
                  'Assign a task or focused block to a specific window.',
                  'خصّص مهمة أو وقت تركيز لفترة محددة.',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleCreateBlock(e)} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="block-task" className="text-xs font-medium">
                    {t('Link Task (optional)', 'ربط مهمة (اختياري)')}
                  </label>
                  <Select
                    id="block-task"
                    value={blockTaskId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setBlockTaskId(nextId);
                      const found = openTasks.find((task) => task.id === nextId);
                      if (found && !blockTitle.trim()) {
                        setBlockTitle(found.title);
                      }
                    }}
                  >
                    <option value="">{t('Standalone activity', 'نشاط مستقل')}</option>
                    {openTasks.map((task) => (
                      <option key={task.id} value={task.id}>
                        {task.title}
                      </option>
                    ))}
                  </Select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="block-title" className="text-xs font-medium">
                    {t('Block Title', 'عنوان الفترة')}
                  </label>
                  <Input
                    id="block-title"
                    placeholder={t('Deep work session', 'جلسة عمل عميق')}
                    value={blockTitle}
                    onChange={(e) => setBlockTitle(e.target.value)}
                    required
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="block-date" className="text-xs font-medium">
                    {t('Date', 'التاريخ')}
                  </label>
                  <Input
                    id="block-date"
                    type="date"
                    value={blockDate}
                    onChange={(e) => setBlockDate(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="block-start" className="text-xs font-medium">
                      {t('Start', 'البداية')}
                    </label>
                    <Input
                      id="block-start"
                      type="time"
                      value={blockStartTime}
                      onChange={(e) => setBlockStartTime(e.target.value)}
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="block-end" className="text-xs font-medium">
                      {t('End', 'النهاية')}
                    </label>
                    <Input
                      id="block-end"
                      type="time"
                      value={blockEndTime}
                      onChange={(e) => setBlockEndTime(e.target.value)}
                      required
                    />
                  </div>
                </div>
                <Button type="submit" disabled={busy || !blockTitle.trim()}>
                  <Plus className="h-4 w-4" />
                  {t('Add time block', 'إضافة كتلة وقت')}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('Fixed Commitments', 'المواعيد الثابتة')}</CardTitle>
              <CardDescription>
                {t(
                  'Protected events that rescheduling will not move.',
                  'مواعيد محمية لا يغيّرها التخطيط التلقائي.',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <form onSubmit={(e) => void handleCreateEvent(e)} className="flex flex-col gap-2">
                <Input
                  aria-label="Commitment title"
                  placeholder={t('Meeting / class / appointment', 'اجتماع / محاضرة / موعد')}
                  value={eventTitle}
                  onChange={(e) => setEventTitle(e.target.value)}
                  required
                />
                <Input
                  aria-label="Commitment date"
                  type="date"
                  value={eventDate}
                  onChange={(e) => setEventDate(e.target.value)}
                  required
                />
                <div className="grid grid-cols-2 gap-2">
                  <Input
                    aria-label="Commitment start time"
                    type="time"
                    value={eventStartTime}
                    onChange={(e) => setEventStartTime(e.target.value)}
                    required
                  />
                  <Input
                    aria-label="Commitment end time"
                    type="time"
                    value={eventEndTime}
                    onChange={(e) => setEventEndTime(e.target.value)}
                    required
                  />
                </div>
                <Button type="submit" variant="outline" disabled={busy || !eventTitle.trim()}>
                  {t('Add fixed commitment', 'إضافة موعد ثابت')}
                </Button>
              </form>

              {planner && planner.calendarEvents.length > 0 ? (
                <div className="space-y-2 pt-2">
                  {planner.calendarEvents.map((ev) => (
                    <div
                      key={ev.id}
                      className="flex items-center justify-between gap-2 rounded-md border p-2 text-xs"
                    >
                      <div>
                        <p className="font-medium">{ev.title}</p>
                        <p className="text-muted-foreground">
                          {ev.startAt} – {ev.endAt.slice(11)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Delete commitment ${ev.title}`}
                        onClick={() => void deleteCalendarEvent(ev.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-primary" />
                {t('Workload & Capacity', 'الحمل والسعة الزمنية')} ({planner?.startDate} –{' '}
                {planner?.endDate})
              </CardTitle>
              <CardDescription>
                {t(
                  'Net available minutes after fixed commitments vs. planned time blocks.',
                  'صافي الدقائق المتاحة بعد المواعيد الثابتة مقارنة بكتل الوقت المخططة.',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {planner?.dayWorkloads.map((day) => {
                const ratio =
                  day.availableMinutes > 0
                    ? Math.round((day.plannedMinutes / day.availableMinutes) * 100)
                    : day.plannedMinutes > 0
                      ? 100
                      : 0;
                return (
                  <div key={day.date} className="flex flex-col gap-1.5 rounded-lg border p-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold">{day.date}</span>
                      <Badge variant={day.isOverloaded ? 'destructive' : 'outline'}>
                        {day.plannedMinutes}
                        {t('m', 'د')} / {day.availableMinutes}
                        {t('m', 'د')}
                      </Badge>
                    </div>
                    <ProgressBar value={Math.min(100, ratio)} label={`${day.date} capacity`} />
                  </div>
                );
              })}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                {t('Scheduled Time Blocks', 'كتل الوقت المجدولة')} (
                {planner?.timeBlocks.length ?? 0})
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {!planner || planner.timeBlocks.length === 0 ? (
                <EmptyState
                  title={t('No time blocks scheduled', 'لا توجد كتل وقت مجدولة')}
                  description={t(
                    'Add a block manually or click Suggest Schedule to allocate your open tasks.',
                    'أضف كتلة يدوياً أو اضغط «اقتراح جدول» لتوزيع مهامك المفتوحة.',
                  )}
                />
              ) : (
                planner.timeBlocks.map((block) => (
                  <div
                    key={block.id}
                    className="hayat-hover-row flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3 text-sm"
                  >
                    <div>
                      <p className="font-medium">{block.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {block.startAt} – {block.endAt.slice(11)} ({block.durationMinutes}
                        {t('m', 'د')})
                        {block.taskTitle ? ` · ${t('Task:', 'المهمة:')} ${block.taskTitle}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={block.status === 'completed' ? 'success' : 'default'}>
                        {labelValue(language, block.status)}
                      </Badge>
                      {block.status !== 'completed' ? (
                        <Button
                          size="sm"
                          variant="outline"
                          sound="complete"
                          onClick={() =>
                            void updateTimeBlock({ id: block.id, status: 'completed' })
                          }
                        >
                          {t('Done', 'إتمام')}
                        </Button>
                      ) : null}
                      <Button
                        size="sm"
                        variant="destructive"
                        aria-label={`Delete time block ${block.title}`}
                        onClick={() => void deleteTimeBlock(block.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('Weekly Availability Rules', 'قواعد التوافر الأسبوعي')}</CardTitle>
              <CardDescription>
                {t(
                  'Toggle working days and default scheduling windows per weekday.',
                  'فعّل أو عطّل أيام العمل وساعات التوافر لكل يوم في الأسبوع.',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {planner?.availabilityRules.map((rule) => (
                <div
                  key={rule.id}
                  className="flex items-center justify-between gap-2 rounded-lg border p-2.5 text-xs"
                >
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={rule.available}
                      onChange={(e) =>
                        void setAvailabilityRule({
                          weekday: rule.weekday,
                          startTime: rule.startTime,
                          endTime: rule.endTime,
                          available: e.target.checked,
                        })
                      }
                    />
                    {weekdayNames[rule.weekday]}
                  </label>
                  <span className="text-muted-foreground">
                    {rule.available ? `${rule.startTime} – ${rule.endTime}` : t('Off', 'إجازة')}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
