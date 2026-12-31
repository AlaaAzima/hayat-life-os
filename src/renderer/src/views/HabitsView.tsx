import { useState } from 'react';
import { Archive, CheckCircle2, Flame, Layers, Plus, Trash2 } from 'lucide-react';
import type { HabitRecurrenceRule, RoutineType } from '@shared/ipc/contracts';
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
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function HabitsView(): React.JSX.Element {
  const {
    habits,
    routines,
    lifeAreas,
    includeArchivedHabits,
    language,
    busy,
    setIncludeArchivedHabits,
    createHabit,
    updateHabit,
    logHabit,
    createRoutine,
    deleteRoutine,
  } = useHayatStore();

  const t = (en: string, ar: string): string => tr(language, en, ar);

  const activeAreas = lifeAreas.filter((area) => area.status === 'active');
  const today = localToday();

  const [name, setName] = useState('');
  const [lifeAreaId, setLifeAreaId] = useState('');
  const [recurrenceRule, setRecurrenceRule] = useState<HabitRecurrenceRule>('daily');
  const [targetValue, setTargetValue] = useState('1');
  const [unit, setUnit] = useState('check');

  const [routineName, setRoutineName] = useState('');
  const [routineType, setRoutineType] = useState<RoutineType>('morning');
  const [routineHabitIds, setRoutineHabitIds] = useState<string[]>([]);

  async function handleCreateHabit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const parsedTarget = Number(targetValue);
    const ok = await createHabit({
      name,
      lifeAreaId: lifeAreaId || null,
      recurrenceRule,
      targetValue: Number.isFinite(parsedTarget) && parsedTarget > 0 ? parsedTarget : 1,
      unit: unit.trim() || 'check',
    });
    if (ok) {
      setName('');
    }
  }

  async function handleCreateRoutine(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const ok = await createRoutine({
      name: routineName,
      routineType,
      habitIds: routineHabitIds,
    });
    if (ok) {
      setRoutineName('');
      setRoutineHabitIds([]);
    }
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t('Habits & Routines', 'العادات والروتين')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              'Track daily commitments, recurrence-aware streaks, completion rates, and morning/evening routines.',
              'تابع التزاماتك اليومية وسلاسل الاستمرارية ومعدلات الإنجاز والروتين الصباحي والمسائي.',
            )}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => void setIncludeArchivedHabits(!includeArchivedHabits)}
        >
          {includeArchivedHabits
            ? t('Hide archived', 'إخفاء المؤرشفة')
            : t('Show archived', 'عرض المؤرشفة')}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle>{t('New Habit', 'عادة جديدة')}</CardTitle>
              <CardDescription>
                {t(
                  'Configure recurrence and custom tracking units.',
                  'حدّد نمط التكرار ووحدة القياس المناسبة.',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleCreateHabit(e)} className="flex flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <label htmlFor="habit-name" className="text-xs font-medium">
                    {t('Habit Name', 'اسم العادة')}
                  </label>
                  <Input
                    id="habit-name"
                    placeholder={t('e.g. Quran reading, Exercise', 'مثال: ورد يومي، رياضة')}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="habit-recurrence" className="text-xs font-medium">
                      {t('Recurrence', 'التكرار')}
                    </label>
                    <Select
                      id="habit-recurrence"
                      value={recurrenceRule}
                      onChange={(e) => setRecurrenceRule(e.target.value as HabitRecurrenceRule)}
                    >
                      <option value="daily">{t('Daily', 'يومياً')}</option>
                      <option value="weekdays">{t('Weekdays', 'أيام العمل')}</option>
                      <option value="weekends">{t('Weekends', 'نهاية الأسبوع')}</option>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="habit-area" className="text-xs font-medium">
                      {t('Life Area', 'مجال الحياة')}
                    </label>
                    <Select
                      id="habit-area"
                      value={lifeAreaId}
                      onChange={(e) => setLifeAreaId(e.target.value)}
                    >
                      <option value="">{t('General', 'عام')}</option>
                      {activeAreas.map((area) => (
                        <option key={area.id} value={area.id}>
                          {area.name}
                        </option>
                      ))}
                    </Select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div className="flex flex-col gap-1">
                    <label htmlFor="habit-target" className="text-xs font-medium">
                      {t('Target', 'الهدف')}
                    </label>
                    <Input
                      id="habit-target"
                      type="number"
                      min="1"
                      value={targetValue}
                      onChange={(e) => setTargetValue(e.target.value)}
                    />
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="habit-unit" className="text-xs font-medium">
                      {t('Unit', 'الوحدة')}
                    </label>
                    <Input
                      id="habit-unit"
                      placeholder={t('check / pages / min', 'مرة / صفحات / دقيقة')}
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                    />
                  </div>
                </div>
                <Button type="submit" disabled={busy || !name.trim()}>
                  <Plus className="h-4 w-4" />
                  {t('Create habit', 'إنشاء العادة')}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-primary" />
                {t('New Routine', 'روتين جديد')}
              </CardTitle>
              <CardDescription>
                {t(
                  'Group habits into morning, evening, or custom routines.',
                  'اجمع العادات داخل روتين صباحي أو مسائي أو مخصص.',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => void handleCreateRoutine(e)} className="flex flex-col gap-3">
                <Input
                  aria-label="Routine name"
                  placeholder={t('Morning Foundation', 'الروتين الصباحي')}
                  value={routineName}
                  onChange={(e) => setRoutineName(e.target.value)}
                  required
                />
                <Select
                  aria-label="Routine type"
                  value={routineType}
                  onChange={(e) => setRoutineType(e.target.value as RoutineType)}
                >
                  <option value="morning">{t('Morning', 'صباحي')}</option>
                  <option value="evening">{t('Evening', 'مسائي')}</option>
                  <option value="custom">{t('Custom', 'مخصص')}</option>
                </Select>
                {habits.length > 0 ? (
                  <div className="flex max-h-32 flex-col gap-1 overflow-y-auto rounded-md border p-2 text-xs">
                    {habits.map((habit) => (
                      <label key={habit.id} className="flex items-center gap-2">
                        <input
                          type="checkbox"
                          checked={routineHabitIds.includes(habit.id)}
                          onChange={() =>
                            setRoutineHabitIds((prev) =>
                              prev.includes(habit.id)
                                ? prev.filter((id) => id !== habit.id)
                                : [...prev, habit.id],
                            )
                          }
                        />
                        <span>{habit.name}</span>
                      </label>
                    ))}
                  </div>
                ) : null}
                <Button type="submit" variant="outline" disabled={busy || !routineName.trim()}>
                  {t('Create routine', 'إنشاء الروتين')}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col gap-6 lg:col-span-2">
          <div className="flex flex-col gap-3">
            <h2 className="text-lg font-semibold">
              {t('Habits', 'العادات')} ({habits.length})
            </h2>
            {habits.length === 0 ? (
              <EmptyState
                title={t('No habits created yet', 'لم تُنشأ عادات بعد')}
                description={t(
                  'Create your first daily or weekly habit on the left to start tracking streaks.',
                  'أضف عادتك الأولى لبدء تتبع السلاسل ونسبة الالتزام.',
                )}
              />
            ) : (
              habits.map((habit) => (
                <Card key={habit.id} className="hayat-hover-row">
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <CardTitle>{habit.name}</CardTitle>
                        <CardDescription>
                          {labelValue(language, habit.recurrenceRule)} · {t('Target', 'الهدف')}{' '}
                          {habit.targetValue} {habit.unit}
                          {habit.lifeAreaName ? ` · ${habit.lifeAreaName}` : ''}
                        </CardDescription>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <Badge variant="primary">
                          <Flame className="h-3 w-3" />
                          {t('Streak', 'السلسلة')} {habit.currentStreak} ({t('Best', 'الأعلى')}{' '}
                          {habit.bestStreak})
                        </Badge>
                        <Badge variant="outline">
                          {t('Rate', 'المعدل')} {habit.completionRate}%
                        </Badge>
                        {habit.status === 'archived' ? (
                          <Badge variant="warning">{t('Archived', 'مؤرشف')}</Badge>
                        ) : null}
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <ProgressBar value={habit.completionRate} label={`${habit.name} consistency`} />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
                        {habit.isScheduledToday
                          ? t('Scheduled today', 'مجدولة اليوم')
                          : t('Not scheduled today', 'غير مجدولة اليوم')}
                      </span>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          sound="complete"
                          variant={habit.todayCompleted ? 'secondary' : 'default'}
                          disabled={busy}
                          onClick={() =>
                            void logHabit({
                              habitId: habit.id,
                              logDate: today,
                              completed: !habit.todayCompleted,
                            })
                          }
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          {habit.todayCompleted
                            ? t('Completed Today', 'تمت اليوم')
                            : t('Complete Today', 'إتمام اليوم')}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            void updateHabit({
                              id: habit.id,
                              status: habit.status === 'archived' ? 'active' : 'archived',
                            })
                          }
                        >
                          <Archive className="h-3.5 w-3.5" />
                          {habit.status === 'archived'
                            ? t('Restore', 'استعادة')
                            : t('Archive', 'أرشفة')}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          {routines.length > 0 ? (
            <div className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">
                {t('Routines', 'الروتينات')} ({routines.length})
              </h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {routines.map((routine) => (
                  <Card key={routine.id} className="hayat-hover-row">
                    <CardHeader className="flex flex-row items-start justify-between pb-2">
                      <div>
                        <CardTitle>{routine.name}</CardTitle>
                        <CardDescription>
                          {labelValue(language, routine.routineType)} · {routine.completedCount}/
                          {routine.totalCount} {t('done today', 'مكتمل اليوم')}
                        </CardDescription>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        aria-label={`Delete routine ${routine.name}`}
                        onClick={() => void deleteRoutine(routine.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </CardHeader>
                    <CardContent className="flex flex-col gap-1.5 text-sm">
                      {routine.habits.map((h) => (
                        <div key={h.id} className="flex items-center justify-between">
                          <span
                            className={h.todayCompleted ? 'line-through text-muted-foreground' : ''}
                          >
                            {h.name}
                          </span>
                          <Badge variant={h.todayCompleted ? 'success' : 'outline'}>
                            {h.todayCompleted ? t('Done', 'تمت') : t('Pending', 'متبقية')}
                          </Badge>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
