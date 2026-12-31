import { useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  AppClassification,
  ScreenTimeMeasurementKind,
  ScreenTimeSource,
} from '@shared/ipc/contracts';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { ProgressBar } from '@/components/ui/progress';
import { Select } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useHayatStore } from '@/hooks/useHayatStore';
import { labelValue, tr } from '@/lib/i18n';

function formatToday(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function WellbeingView(): React.JSX.Element {
  const {
    wellbeing,
    wellbeingStartDate,
    wellbeingEndDate,
    language,
    busy,
    setWellbeingWindow,
    createAppCategory,
    logScreenTime,
    importScreenTime,
    deleteScreenTime,
    logDistraction,
    deleteDistraction,
    startPhoneFreeSession,
    stopPhoneFreeSession,
    setUsageLimit,
    deleteUsageLimit,
    createReductionPlan,
    updateReductionPlan,
  } = useHayatStore();

  const t = (en: string, ar: string): string => tr(language, en, ar);

  const [rangeStart, setRangeStart] = useState(wellbeingStartDate);
  const [rangeEnd, setRangeEnd] = useState(wellbeingEndDate);

  const [categoryName, setCategoryName] = useState('');
  const [categoryClassification, setCategoryClassification] =
    useState<AppClassification>('distracting');

  const [appName, setAppName] = useState('');
  const [logCategoryId, setLogCategoryId] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('30');
  const [logDate, setLogDate] = useState(formatToday());
  const [source, setSource] = useState<ScreenTimeSource>('manual');
  const [measurementKind, setMeasurementKind] = useState<ScreenTimeMeasurementKind>('recorded');
  const [logNotes, setLogNotes] = useState('');

  const [importFormat, setImportFormat] = useState<'csv' | 'json'>('csv');
  const [importKind, setImportKind] = useState<ScreenTimeMeasurementKind>('recorded');
  const [importRaw, setImportRaw] = useState('');

  const [trigger, setTrigger] = useState('');
  const [distractionApp, setDistractionApp] = useState('');
  const [distractionMinutes, setDistractionMinutes] = useState('15');
  const [distractionDesc, setDistractionDesc] = useState('');

  const [phoneFreePlanned, setPhoneFreePlanned] = useState('45');
  const [phoneFreeNotes, setPhoneFreeNotes] = useState('');

  const [limitCategoryId, setLimitCategoryId] = useState('');
  const [dailyLimitMinutes, setDailyLimitMinutes] = useState('90');

  const [planTitle, setPlanTitle] = useState('');
  const [planCategoryId, setPlanCategoryId] = useState('');
  const [planBaseline, setPlanBaseline] = useState('120');
  const [planTarget, setPlanTarget] = useState('60');
  const [planEndDate, setPlanEndDate] = useState(formatToday());

  if (!wellbeing) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t('Digital Wellbeing', 'العافية الرقمية')}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t('Loading digital wellbeing telemetry...', 'جارٍ تحميل بيانات العافية الرقمية...')}
        </p>
      </div>
    );
  }

  async function handleFilterRange(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    await setWellbeingWindow(rangeStart, rangeEnd);
  }

  async function handleCreateCategory(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!categoryName.trim()) return;
    const ok = await createAppCategory({
      name: categoryName.trim(),
      classification: categoryClassification,
    });
    if (ok) {
      setCategoryName('');
    }
  }

  async function handleLogScreenTime(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const mins = Number(durationMinutes);
    if (!appName.trim() || !Number.isFinite(mins) || mins <= 0) return;
    const ok = await logScreenTime({
      applicationName: appName.trim(),
      categoryId: logCategoryId || null,
      durationMinutes: Math.round(mins),
      source,
      measurementKind,
      logDate,
      notes: logNotes.trim(),
    });
    if (ok) {
      setAppName('');
      setLogNotes('');
    }
  }

  async function handleImport(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!importRaw.trim()) return;
    const ok = await importScreenTime({
      format: importFormat,
      rawContent: importRaw,
      defaultMeasurementKind: importKind,
    });
    if (ok) {
      setImportRaw('');
    }
  }

  async function handleLogDistraction(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!trigger.trim()) return;
    const ok = await logDistraction({
      trigger: trigger.trim(),
      applicationName: distractionApp.trim(),
      durationMinutes: Math.max(0, Math.round(Number(distractionMinutes) || 0)),
      description: distractionDesc.trim(),
    });
    if (ok) {
      setTrigger('');
      setDistractionApp('');
      setDistractionDesc('');
    }
  }

  async function handleStartPhoneFree(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const mins = Math.max(5, Math.round(Number(phoneFreePlanned) || 45));
    const ok = await startPhoneFreeSession({
      plannedMinutes: mins,
      notes: phoneFreeNotes.trim(),
    });
    if (ok) {
      setPhoneFreeNotes('');
    }
  }

  async function handleSetLimit(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    const mins = Math.max(1, Math.round(Number(dailyLimitMinutes) || 60));
    await setUsageLimit({
      categoryId: limitCategoryId || null,
      dailyLimitMinutes: mins,
    });
  }

  async function handleCreatePlan(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!planTitle.trim()) return;
    const ok = await createReductionPlan({
      title: planTitle.trim(),
      categoryId: planCategoryId || null,
      baselineMinutes: Math.max(1, Math.round(Number(planBaseline) || 120)),
      targetMinutes: Math.max(0, Math.round(Number(planTarget) || 60)),
      endDate: planEndDate,
    });
    if (ok) {
      setPlanTitle('');
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">
            {t('Digital Wellbeing', 'العافية الرقمية')}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {t(
              'Track manual and imported screen time, manage daily usage limits, log distraction triggers, and run phone-free focus sessions.',
              'تابع وقت الشاشة المسجل والمستورد، وأدر حدود الاستخدام اليومية، وسجّل مسببات التشتت، وابدأ جلسات تركيز بعيداً عن الهاتف.',
            )}
          </p>
        </div>

        <form onSubmit={handleFilterRange} className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="wb-start" className="mb-1 block text-xs text-muted-foreground">
              {t('From', 'من')}
            </label>
            <Input
              id="wb-start"
              type="date"
              value={rangeStart}
              onChange={(e) => setRangeStart(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="wb-end" className="mb-1 block text-xs text-muted-foreground">
              {t('To', 'إلى')}
            </label>
            <Input
              id="wb-end"
              type="date"
              value={rangeEnd}
              onChange={(e) => setRangeEnd(e.target.value)}
            />
          </div>
          <Button type="submit" variant="outline" disabled={busy}>
            {t('Apply range', 'تطبيق الفترة')}
          </Button>
        </form>
      </div>

      <Alert variant={wellbeing.summary.isPatternDataSufficient ? 'default' : 'destructive'}>
        <div className="space-y-1 text-xs">
          <p className="font-medium">
            {wellbeing.summary.isPatternDataSufficient
              ? t('Usage Pattern Summary', 'ملخص نمط الاستخدام')
              : t(
                  'Pattern Data Notice (BR-040 / BR-043)',
                  'تنبيه كفاية بيانات النمط (BR-040 / BR-043)',
                )}
          </p>
          {wellbeing.summary.patternInsights.map((insight, index) => (
            <p key={index}>{insight}</p>
          ))}
          <p className="text-muted-foreground">
            {t(
              'Desktop scope: mobile app blocking requires a dedicated companion integration; HAYAT tracks manual entries, CSV/JSON imports, and phone-free focus sessions honestly without claiming remote device control.',
              'نطاق سطح المكتب: حظر تطبيقات الهاتف يتطلب تكاملاً مخصصاً عبر الهاتف؛ يتتبع تطبيق حياة الإدخالات اليدوية، واستيراد CSV/JSON، وجلسات التركيز بدون هاتف بشفافية دون ادعاء التحكم عن بُعد في الأجهزة.',
            )}
          </p>
        </div>
      </Alert>

      <section className="grid gap-6 rounded-xl border border-border bg-card p-6 md:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-xs text-muted-foreground">
            {t('Total Screen Time', 'إجمالي وقت الشاشة')} ({wellbeing.startDate} –{' '}
            {wellbeing.endDate})
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {wellbeing.summary.totalMinutes}
            {t('m', ' د')}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
            <Badge variant="outline">
              {t('Manual', 'يدوي')}: {wellbeing.summary.manualMinutes}
              {t('m', ' د')}
            </Badge>
            <Badge variant="outline">
              {t('Imported', 'مستورد')}: {wellbeing.summary.importedMinutes}
              {t('m', ' د')}
            </Badge>
          </div>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            {t('Measurement Breakdown (BR-043)', 'تفصيل نوع القياس (BR-043)')}
          </p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {wellbeing.summary.recordedMinutes}
            {t('m recorded', ' د مسجّل بدقة')}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t('Estimated', 'تقديري')}: {wellbeing.summary.estimatedMinutes}
            {t('m', ' د')} · {t('Integration', 'تكامل')}: {wellbeing.summary.integrationMinutes}
            {t('m', ' د')}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">{t('Category Quality', 'جودة التصنيف')}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {wellbeing.summary.productiveMinutes}
            {t('m productive', ' د مثمرة')}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t('Distracting', 'مشتّت')}: {wellbeing.summary.distractingMinutes}
            {t('m', ' د')} · {t('Distraction events', 'مرات التشتت')}:{' '}
            {wellbeing.summary.totalDistractionEvents}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">{t('Phone-Free Time', 'الوقت بدون هاتف')}</p>
          <p className="mt-1 text-2xl font-semibold tracking-tight">
            {wellbeing.summary.totalPhoneFreeMinutes}
            {t('m', ' د')}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {t(
              'Completed offline / phone-free sessions in range',
              'الجلسات المكتملة بدون هاتف خلال الفترة المحددة',
            )}
          </p>
        </div>
      </section>

      <Card>
        <CardHeader>
          <CardTitle>
            {t('Screen Time & Phone-Free Trend', 'اتجاه وقت الشاشة والوقت بدون هاتف')}
          </CardTitle>
          <CardDescription>
            {t(
              'Distinguishes manually logged usage, imported records, and completed phone-free minutes.',
              'يميّز بين الاستخدام المسجّل يدوياً، والسجلات المستوردة، ودقائق الجلسات المكتملة بدون هاتف.',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%" minWidth={240} minHeight={200}>
              <BarChart data={wellbeing.dailySeries}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend />
                <Bar
                  dataKey="manualMinutes"
                  name={t('Manual (m)', 'يدوي (د)')}
                  fill="#9B8B78"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="importedMinutes"
                  name={t('Imported (m)', 'مستورد (د)')}
                  fill="#D7B9AE"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="phoneFreeMinutes"
                  name={t('Phone-Free (m)', 'بدون هاتف (د)')}
                  fill="#A6B5A0"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              {t('Log Screen Time & App Categories', 'تسجيل وقت الشاشة وتصنيفات التطبيقات')}
            </CardTitle>
            <CardDescription>
              {t(
                'Categorize apps (FR-121) and record screen time with explicit source & measurement type.',
                'صنّف التطبيقات (FR-121) وسجّل وقت الشاشة مع توضيح المصدر ونوع القياس.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form
              onSubmit={handleCreateCategory}
              className="grid gap-2 sm:grid-cols-[1fr_auto_auto]"
            >
              <Input
                aria-label={t('Category Name', 'اسم التصنيف')}
                placeholder={t(
                  'New category (e.g., Social Media)',
                  'تصنيف جديد (مثلاً: تواصل اجتماعي)',
                )}
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
              />
              <Select
                aria-label={t('Category Classification', 'نوع التصنيف')}
                value={categoryClassification}
                onChange={(e) => setCategoryClassification(e.target.value as AppClassification)}
              >
                <option value="productive">{t('Productive', 'مثمر')}</option>
                <option value="neutral">{t('Neutral', 'محايد')}</option>
                <option value="distracting">{t('Distracting', 'مشتّت')}</option>
              </Select>
              <Button type="submit" variant="outline" disabled={busy || !categoryName.trim()}>
                {t('Add category', 'إضافة تصنيف')}
              </Button>
            </form>

            {wellbeing.categories.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {wellbeing.categories.map((cat) => (
                  <Badge
                    key={cat.id}
                    variant={
                      cat.classification === 'productive'
                        ? 'success'
                        : cat.classification === 'distracting'
                          ? 'destructive'
                          : 'outline'
                    }
                  >
                    {cat.name} ({labelValue(language, cat.classification)})
                  </Badge>
                ))}
              </div>
            ) : null}

            <form onSubmit={handleLogScreenTime} className="space-y-3 border-t pt-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="wb-app" className="mb-1 block text-xs font-medium">
                    {t('Application Name', 'اسم التطبيق')}
                  </label>
                  <Input
                    id="wb-app"
                    placeholder={t('e.g., YouTube or VS Code', 'مثلاً: YouTube أو VS Code')}
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="wb-cat" className="mb-1 block text-xs font-medium">
                    {t('App Category', 'تصنيف التطبيق')}
                  </label>
                  <Select
                    id="wb-cat"
                    value={logCategoryId}
                    onChange={(e) => setLogCategoryId(e.target.value)}
                  >
                    <option value="">{t('Uncategorized', 'غير مصنّف')}</option>
                    {wellbeing.categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label htmlFor="wb-mins" className="mb-1 block text-xs font-medium">
                    {t('Duration (minutes)', 'المدة (بالدقائق)')}
                  </label>
                  <Input
                    id="wb-mins"
                    type="number"
                    min={1}
                    max={1440}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="wb-date" className="mb-1 block text-xs font-medium">
                    {t('Date', 'التاريخ')}
                  </label>
                  <Input
                    id="wb-date"
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="wb-source" className="mb-1 block text-xs font-medium">
                    {t('Record Source', 'مصدر السجل')}
                  </label>
                  <Select
                    id="wb-source"
                    value={source}
                    onChange={(e) => setSource(e.target.value as ScreenTimeSource)}
                  >
                    <option value="manual">{t('Manual entry', 'إدخال يدوي')}</option>
                    <option value="integration">{t('Integration entry', 'إدخال عبر تكامل')}</option>
                  </Select>
                </div>
                <div>
                  <label htmlFor="wb-kind" className="mb-1 block text-xs font-medium">
                    {t('Measurement Kind', 'نوع القياس')}
                  </label>
                  <Select
                    id="wb-kind"
                    value={measurementKind}
                    onChange={(e) =>
                      setMeasurementKind(e.target.value as ScreenTimeMeasurementKind)
                    }
                  >
                    <option value="recorded">{t('Recorded (measured)', 'مسجّل (مقاس)')}</option>
                    <option value="estimated">{t('Estimated', 'تقديري')}</option>
                  </Select>
                </div>
              </div>
              <Input
                aria-label={t('Screen time notes', 'ملاحظات وقت الشاشة')}
                placeholder={t('Optional note...', 'ملاحظة اختيارية...')}
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
              />
              <Button type="submit" disabled={busy || !appName.trim()}>
                {t('Log screen time', 'تسجيل وقت الشاشة')}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {t('Import Screen Time (CSV / JSON)', 'استيراد وقت الشاشة (CSV / JSON)')}
            </CardTitle>
            <CardDescription>
              {language === 'ar' ? (
                <>
                  استورد سجلات وقت الشاشة المصدّرة (FR-130). يتم وسم جميع السجلات المستوردة بوضوح
                  بصفة <code>مستورد</code>.
                </>
              ) : (
                <>
                  Import exported screen time records (FR-130). All imported records are explicitly
                  tagged as <code>imported</code>.
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleImport} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="wb-import-fmt" className="mb-1 block text-xs font-medium">
                    {t('Format', 'الصيغة')}
                  </label>
                  <Select
                    id="wb-import-fmt"
                    value={importFormat}
                    onChange={(e) => setImportFormat(e.target.value as 'csv' | 'json')}
                  >
                    <option value="csv">CSV</option>
                    <option value="json">JSON</option>
                  </Select>
                </div>
                <div>
                  <label htmlFor="wb-import-kind" className="mb-1 block text-xs font-medium">
                    {t('Default Measurement', 'القياس الافتراضي')}
                  </label>
                  <Select
                    id="wb-import-kind"
                    value={importKind}
                    onChange={(e) => setImportKind(e.target.value as ScreenTimeMeasurementKind)}
                  >
                    <option value="recorded">{t('Recorded', 'مسجّل')}</option>
                    <option value="estimated">{t('Estimated', 'تقديري')}</option>
                  </Select>
                </div>
              </div>
              <div>
                <label htmlFor="wb-import-raw" className="mb-1 block text-xs font-medium">
                  {t('Paste CSV or JSON Data', 'الصق بيانات CSV أو JSON')}
                </label>
                <Textarea
                  id="wb-import-raw"
                  rows={6}
                  placeholder={
                    importFormat === 'csv'
                      ? 'application,minutes,date,category\nInstagram,45,2026-12-29,Social Media'
                      : '[{"applicationName":"Instagram","durationMinutes":45,"logDate":"2026-12-29","category":"Social Media"}]'
                  }
                  value={importRaw}
                  onChange={(e) => setImportRaw(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={busy || !importRaw.trim()}>
                {t('Import screen time', 'استيراد وقت الشاشة')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              {t('Phone-Free Sessions & Distraction Triggers', 'جلسات بدون هاتف ومسببات التشتت')}
            </CardTitle>
            <CardDescription>
              {t(
                'Run intentional phone-free blocks (FR-123) and record distraction triggers (FR-125, FR-126).',
                'نفّذ فترات مقصودة بدون هاتف (FR-123) وسجّل محفزات التشتت (FR-125, FR-126).',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {wellbeing.activePhoneFreeSession ? (
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">
                      {t('Active Phone-Free Session', 'جلسة نشطة بدون هاتف')}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t('Planned', 'المخطط')}: {wellbeing.activePhoneFreeSession.plannedMinutes}
                      {t('m', ' د')} · {t('Started', 'بدأت')}:{' '}
                      {new Date(wellbeing.activePhoneFreeSession.startedAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <Badge variant="success">{labelValue(language, 'active')}</Badge>
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void stopPhoneFreeSession({
                        sessionId: wellbeing.activePhoneFreeSession!.id,
                        status: 'completed',
                      })
                    }
                  >
                    {t('Complete phone-free', 'إكمال الجلسة')}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() =>
                      void stopPhoneFreeSession({
                        sessionId: wellbeing.activePhoneFreeSession!.id,
                        status: 'cancelled',
                      })
                    }
                  >
                    {t('Cancel session', 'إلغاء الجلسة')}
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleStartPhoneFree} className="flex flex-wrap items-end gap-2">
                <div className="w-32">
                  <label htmlFor="wb-pf-mins" className="mb-1 block text-xs font-medium">
                    {t('Planned (min)', 'المدة المخططة (د)')}
                  </label>
                  <Input
                    id="wb-pf-mins"
                    type="number"
                    min={5}
                    max={720}
                    value={phoneFreePlanned}
                    onChange={(e) => setPhoneFreePlanned(e.target.value)}
                  />
                </div>
                <div className="flex-1 min-w-[160px]">
                  <label htmlFor="wb-pf-notes" className="mb-1 block text-xs font-medium">
                    {t('Intention / Notes', 'النية / الملاحظات')}
                  </label>
                  <Input
                    id="wb-pf-notes"
                    placeholder={t('Deep reading without phone', 'قراءة عميقة بدون هاتف')}
                    value={phoneFreeNotes}
                    onChange={(e) => setPhoneFreeNotes(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={busy}>
                  {t('Start phone-free', 'بدء جلسة بدون هاتف')}
                </Button>
              </form>
            )}

            <form onSubmit={handleLogDistraction} className="space-y-3 border-t pt-4">
              <div className="grid gap-2 sm:grid-cols-3">
                <Input
                  aria-label={t('Distraction Trigger', 'محفز التشتت')}
                  placeholder={t(
                    'Trigger (e.g., Boredom, Notification)',
                    'المحفز (مثلاً: الملل، إشعار)',
                  )}
                  value={trigger}
                  onChange={(e) => setTrigger(e.target.value)}
                />
                <Input
                  aria-label={t('Distraction App', 'تطبيق التشتت')}
                  placeholder={t('App (optional)', 'التطبيق (اختياري)')}
                  value={distractionApp}
                  onChange={(e) => setDistractionApp(e.target.value)}
                />
                <Input
                  aria-label={t('Distraction Minutes', 'دقائق التشتت')}
                  type="number"
                  min={0}
                  max={1440}
                  value={distractionMinutes}
                  onChange={(e) => setDistractionMinutes(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Input
                  aria-label={t('Distraction Description', 'وصف التشتت')}
                  placeholder={t(
                    'What happened or how to prevent it next time?',
                    'ماذا حدث وكيف تمنعه في المرة القادمة؟',
                  )}
                  value={distractionDesc}
                  onChange={(e) => setDistractionDesc(e.target.value)}
                />
                <Button type="submit" variant="outline" disabled={busy || !trigger.trim()}>
                  {t('Log distraction', 'تسجيل التشتت')}
                </Button>
              </div>
            </form>

            {wellbeing.distractions.length > 0 ? (
              <div className="space-y-2">
                {wellbeing.distractions.slice(0, 6).map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-md border px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-medium">{item.trigger}</span>
                      {item.applicationName ? ` · ${item.applicationName}` : ''} ·{' '}
                      {item.durationMinutes}
                      {t('m', ' د')} ({item.logDate})
                      {item.description ? (
                        <p className="text-muted-foreground">{item.description}</p>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void deleteDistraction(item.id)}
                    >
                      {t('Remove', 'إزالة')}
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>
              {t(
                'Daily Targets & Gradual Reduction Plans',
                'الأهداف اليومية وخطط التقليل التدريجي',
              )}
            </CardTitle>
            <CardDescription>
              {t(
                'Configure daily screen time limits (FR-122) and multi-week reduction targets (FR-127).',
                'اضبط حدود الاستخدام اليومي (FR-122) وأهداف التقليل على مدار الأسابيع (FR-127).',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleSetLimit} className="grid gap-2 sm:grid-cols-[1fr_110px_auto]">
              <Select
                aria-label={t('Limit Category', 'تصنيف الحد اليومي')}
                value={limitCategoryId}
                onChange={(e) => setLimitCategoryId(e.target.value)}
              >
                <option value="">
                  {t('All screen time (Daily total)', 'كل وقت الشاشة (الإجمالي اليومي)')}
                </option>
                {wellbeing.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
              <Input
                aria-label={t('Daily Limit Minutes', 'الحد اليومي بالدقائق')}
                type="number"
                min={1}
                max={1440}
                value={dailyLimitMinutes}
                onChange={(e) => setDailyLimitMinutes(e.target.value)}
              />
              <Button type="submit" disabled={busy}>
                {t('Set target', 'تعيين الهدف')}
              </Button>
            </form>

            {wellbeing.usageLimits.length > 0 ? (
              <div className="space-y-2">
                {wellbeing.usageLimits.map((limit) => {
                  const pct = Math.min(
                    100,
                    Math.round((limit.todayMinutes / limit.dailyLimitMinutes) * 100),
                  );
                  return (
                    <div key={limit.id} className="space-y-1.5 rounded-md border p-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">
                          {limit.categoryName ?? t('All Screen Time', 'كل وقت الشاشة')} —{' '}
                          {limit.todayMinutes} / {limit.dailyLimitMinutes}{' '}
                          {t('min today', 'دقيقة اليوم')}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Badge variant={limit.isExceeded ? 'destructive' : 'success'}>
                            {limit.isExceeded
                              ? t('Exceeded', 'تم التجاوز')
                              : t('On Target', 'ضمن الهدف')}
                          </Badge>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => void deleteUsageLimit(limit.id)}
                          >
                            {t('Remove', 'إزالة')}
                          </Button>
                        </div>
                      </div>
                      <ProgressBar
                        value={pct}
                        label={t('Daily target usage', 'الاستهلاك من الهدف اليومي')}
                      />
                    </div>
                  );
                })}
              </div>
            ) : null}

            <form onSubmit={handleCreatePlan} className="space-y-3 border-t pt-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  aria-label={t('Reduction Plan Title', 'عنوان خطة التقليل')}
                  placeholder={t(
                    'Plan title (e.g., Cut Social Scrolling)',
                    'عنوان الخطة (مثلاً: تقليل تصفح التواصل)',
                  )}
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                />
                <Select
                  aria-label={t('Reduction Plan Category', 'تصنيف خطة التقليل')}
                  value={planCategoryId}
                  onChange={(e) => setPlanCategoryId(e.target.value)}
                >
                  <option value="">{t('All screen time', 'كل وقت الشاشة')}</option>
                  {wellbeing.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Select>
                <div>
                  <label htmlFor="wb-plan-base" className="mb-1 block text-xs font-medium">
                    {t('Baseline (min/day)', 'المعدل الأساسي (د/يوم)')}
                  </label>
                  <Input
                    id="wb-plan-base"
                    type="number"
                    min={1}
                    value={planBaseline}
                    onChange={(e) => setPlanBaseline(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="wb-plan-target" className="mb-1 block text-xs font-medium">
                    {t('Target (min/day)', 'الهدف (د/يوم)')}
                  </label>
                  <Input
                    id="wb-plan-target"
                    type="number"
                    min={0}
                    value={planTarget}
                    onChange={(e) => setPlanTarget(e.target.value)}
                  />
                </div>
              </div>
              <div className="flex flex-wrap items-end gap-2">
                <div>
                  <label htmlFor="wb-plan-end" className="mb-1 block text-xs font-medium">
                    {t('Target End Date', 'تاريخ الانتهاء المستهدف')}
                  </label>
                  <Input
                    id="wb-plan-end"
                    type="date"
                    value={planEndDate}
                    onChange={(e) => setPlanEndDate(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="outline" disabled={busy || !planTitle.trim()}>
                  {t('Create reduction plan', 'إنشاء خطة تقليل')}
                </Button>
              </div>
            </form>

            {wellbeing.reductionPlans.length > 0 ? (
              <div className="space-y-2">
                {wellbeing.reductionPlans.map((plan) => (
                  <div
                    key={plan.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-3 text-xs"
                  >
                    <div>
                      <p className="font-medium">
                        {plan.title} ({plan.categoryName ?? t('All', 'الكل')})
                      </p>
                      <p className="text-muted-foreground">
                        {t('Baseline', 'الأساس')} {plan.baselineMinutes}
                        {t('m', ' د')} → {t('Target', 'الهدف')} {plan.targetMinutes}
                        {t('m', ' د')} · {t('Current avg', 'المتوسط الحالي')}:{' '}
                        {plan.currentDailyAverageMinutes}
                        {t('m/day', ' د/يوم')} · {t('Until', 'حتى')} {plan.endDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={plan.status === 'completed' ? 'success' : 'outline'}>
                        {labelValue(language, plan.status)}
                      </Badge>
                      {plan.status === 'active' ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() =>
                            void updateReductionPlan({ id: plan.id, status: 'completed' })
                          }
                        >
                          {t('Mark completed', 'تعيين كمكتملة')}
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{t('Screen Time Records', 'سجلات وقت الشاشة')}</CardTitle>
          <CardDescription>
            {language === 'ar' ? (
              <>
                يوضح كل سجل مصدره (<code>يدوي</code> / <code>مستورد</code> / <code>تكامل</code>)
                ونوع قياسه (<code>مسجّل</code> / <code>تقديري</code>).
              </>
            ) : (
              <>
                Every record clearly shows its source (<code>manual</code> / <code>imported</code> /{' '}
                <code>integration</code>) and measurement kind (<code>recorded</code> /{' '}
                <code>estimated</code>).
              </>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {wellbeing.screenTimeLogs.length === 0 ? (
            <EmptyState
              title={t('No screen time records yet', 'لا توجد سجلات وقت شاشة بعد')}
              description={t(
                'Log an application session manually or import a CSV/JSON file above.',
                'سجّل جلسة استخدام تطبيق يدوياً أو استورد ملف CSV/JSON من الأعلى.',
              )}
            />
          ) : (
            <div className="space-y-2">
              {wellbeing.screenTimeLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
                >
                  <div className="space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-medium">{log.applicationName}</span>
                      <Badge variant="outline">
                        {log.durationMinutes}
                        {t('m', ' د')}
                      </Badge>
                      <Badge variant={log.source === 'imported' ? 'warning' : 'default'}>
                        {labelValue(language, log.source)}
                      </Badge>
                      <Badge variant={log.measurementKind === 'estimated' ? 'warning' : 'success'}>
                        {labelValue(language, log.measurementKind)}
                      </Badge>
                      {log.categoryName ? (
                        <Badge variant="outline">{log.categoryName}</Badge>
                      ) : null}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {log.logDate}
                      {log.notes ? ` · ${log.notes}` : ''}
                    </p>
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => void deleteScreenTime(log.id)}
                  >
                    {t('Delete', 'حذف')}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
