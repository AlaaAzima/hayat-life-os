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
        <h1 className="text-2xl font-semibold tracking-tight">Digital Wellbeing</h1>
        <p className="text-sm text-muted-foreground">Loading digital wellbeing telemetry...</p>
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Digital Wellbeing</h1>
          <p className="text-sm text-muted-foreground">
            Track manual and imported screen time, manage daily usage limits, log distraction
            triggers, and run phone-free focus sessions.
          </p>
        </div>

        <form onSubmit={handleFilterRange} className="flex flex-wrap items-end gap-2">
          <div>
            <label htmlFor="wb-start" className="mb-1 block text-xs text-muted-foreground">
              From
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
              To
            </label>
            <Input
              id="wb-end"
              type="date"
              value={rangeEnd}
              onChange={(e) => setRangeEnd(e.target.value)}
            />
          </div>
          <Button type="submit" variant="outline" disabled={busy}>
            Apply range
          </Button>
        </form>
      </div>

      <Alert variant={wellbeing.summary.isPatternDataSufficient ? 'default' : 'destructive'}>
        <div className="space-y-1 text-xs">
          <p className="font-medium">
            {wellbeing.summary.isPatternDataSufficient
              ? 'Usage Pattern Summary'
              : 'Pattern Data Notice (BR-040 / BR-043)'}
          </p>
          {wellbeing.summary.patternInsights.map((insight, index) => (
            <p key={index}>{insight}</p>
          ))}
          <p className="text-muted-foreground">
            Desktop scope: mobile app blocking requires a dedicated companion integration; HAYAT
            tracks manual entries, CSV/JSON imports, and phone-free focus sessions honestly without
            claiming remote device control.
          </p>
        </div>
      </Alert>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>
              Total Screen Time ({wellbeing.startDate} – {wellbeing.endDate})
            </CardDescription>
            <CardTitle className="text-2xl">{wellbeing.summary.totalMinutes}m</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5 text-xs">
            <Badge variant="outline">Manual: {wellbeing.summary.manualMinutes}m</Badge>
            <Badge variant="outline">Imported: {wellbeing.summary.importedMinutes}m</Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Measurement Breakdown (BR-043)</CardDescription>
            <CardTitle className="text-2xl">
              {wellbeing.summary.recordedMinutes}m recorded
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Estimated: {wellbeing.summary.estimatedMinutes}m · Integration:{' '}
            {wellbeing.summary.integrationMinutes}m
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Category Quality</CardDescription>
            <CardTitle className="text-2xl">
              {wellbeing.summary.productiveMinutes}m productive
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Distracting: {wellbeing.summary.distractingMinutes}m · Distraction events:{' '}
            {wellbeing.summary.totalDistractionEvents}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Phone-Free Time</CardDescription>
            <CardTitle className="text-2xl">{wellbeing.summary.totalPhoneFreeMinutes}m</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Completed offline / phone-free sessions in range
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Screen Time & Phone-Free Trend</CardTitle>
          <CardDescription>
            Distinguishes manually logged usage, imported records, and completed phone-free minutes.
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
                  name="Manual (m)"
                  fill="#6C63FF"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="importedMinutes"
                  name="Imported (m)"
                  fill="#E8B56A"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="phoneFreeMinutes"
                  name="Phone-Free (m)"
                  fill="#52C48A"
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
            <CardTitle>Log Screen Time & App Categories</CardTitle>
            <CardDescription>
              Categorize apps (FR-121) and record screen time with explicit source & measurement
              type.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <form
              onSubmit={handleCreateCategory}
              className="grid gap-2 sm:grid-cols-[1fr_auto_auto]"
            >
              <Input
                aria-label="Category Name"
                placeholder="New category (e.g., Social Media)"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
              />
              <Select
                aria-label="Category Classification"
                value={categoryClassification}
                onChange={(e) => setCategoryClassification(e.target.value as AppClassification)}
              >
                <option value="productive">Productive</option>
                <option value="neutral">Neutral</option>
                <option value="distracting">Distracting</option>
              </Select>
              <Button type="submit" variant="outline" disabled={busy || !categoryName.trim()}>
                Add category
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
                    {cat.name} ({cat.classification})
                  </Badge>
                ))}
              </div>
            ) : null}

            <form onSubmit={handleLogScreenTime} className="space-y-3 border-t pt-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="wb-app" className="mb-1 block text-xs font-medium">
                    Application Name
                  </label>
                  <Input
                    id="wb-app"
                    placeholder="e.g., YouTube or VS Code"
                    value={appName}
                    onChange={(e) => setAppName(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="wb-cat" className="mb-1 block text-xs font-medium">
                    App Category
                  </label>
                  <Select
                    id="wb-cat"
                    value={logCategoryId}
                    onChange={(e) => setLogCategoryId(e.target.value)}
                  >
                    <option value="">Uncategorized</option>
                    {wellbeing.categories.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <label htmlFor="wb-mins" className="mb-1 block text-xs font-medium">
                    Duration (minutes)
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
                    Date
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
                    Record Source
                  </label>
                  <Select
                    id="wb-source"
                    value={source}
                    onChange={(e) => setSource(e.target.value as ScreenTimeSource)}
                  >
                    <option value="manual">Manual entry</option>
                    <option value="integration">Integration entry</option>
                  </Select>
                </div>
                <div>
                  <label htmlFor="wb-kind" className="mb-1 block text-xs font-medium">
                    Measurement Kind
                  </label>
                  <Select
                    id="wb-kind"
                    value={measurementKind}
                    onChange={(e) =>
                      setMeasurementKind(e.target.value as ScreenTimeMeasurementKind)
                    }
                  >
                    <option value="recorded">Recorded (measured)</option>
                    <option value="estimated">Estimated</option>
                  </Select>
                </div>
              </div>
              <Input
                aria-label="Screen time notes"
                placeholder="Optional note..."
                value={logNotes}
                onChange={(e) => setLogNotes(e.target.value)}
              />
              <Button type="submit" disabled={busy || !appName.trim()}>
                Log screen time
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Import Screen Time (CSV / JSON)</CardTitle>
            <CardDescription>
              Import exported screen time records (FR-130). All imported records are explicitly
              tagged as <code>imported</code>.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleImport} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="wb-import-fmt" className="mb-1 block text-xs font-medium">
                    Format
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
                    Default Measurement
                  </label>
                  <Select
                    id="wb-import-kind"
                    value={importKind}
                    onChange={(e) => setImportKind(e.target.value as ScreenTimeMeasurementKind)}
                  >
                    <option value="recorded">Recorded</option>
                    <option value="estimated">Estimated</option>
                  </Select>
                </div>
              </div>
              <div>
                <label htmlFor="wb-import-raw" className="mb-1 block text-xs font-medium">
                  Paste CSV or JSON Data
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
                Import screen time
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Phone-Free Sessions & Distraction Triggers</CardTitle>
            <CardDescription>
              Run intentional phone-free blocks (FR-123) and record distraction triggers (FR-125,
              FR-126).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {wellbeing.activePhoneFreeSession ? (
              <div className="rounded-lg border border-primary/40 bg-primary/5 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-semibold">Active Phone-Free Session</p>
                    <p className="text-xs text-muted-foreground">
                      Planned: {wellbeing.activePhoneFreeSession.plannedMinutes}m · Started:{' '}
                      {new Date(wellbeing.activePhoneFreeSession.startedAt).toLocaleTimeString()}
                    </p>
                  </div>
                  <Badge variant="success">Active</Badge>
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
                    Complete phone-free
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
                    Cancel session
                  </Button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleStartPhoneFree} className="flex flex-wrap items-end gap-2">
                <div className="w-32">
                  <label htmlFor="wb-pf-mins" className="mb-1 block text-xs font-medium">
                    Planned (min)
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
                    Intention / Notes
                  </label>
                  <Input
                    id="wb-pf-notes"
                    placeholder="Deep reading without phone"
                    value={phoneFreeNotes}
                    onChange={(e) => setPhoneFreeNotes(e.target.value)}
                  />
                </div>
                <Button type="submit" disabled={busy}>
                  Start phone-free
                </Button>
              </form>
            )}

            <form onSubmit={handleLogDistraction} className="space-y-3 border-t pt-4">
              <div className="grid gap-2 sm:grid-cols-3">
                <Input
                  aria-label="Distraction Trigger"
                  placeholder="Trigger (e.g., Boredom, Notification)"
                  value={trigger}
                  onChange={(e) => setTrigger(e.target.value)}
                />
                <Input
                  aria-label="Distraction App"
                  placeholder="App (optional)"
                  value={distractionApp}
                  onChange={(e) => setDistractionApp(e.target.value)}
                />
                <Input
                  aria-label="Distraction Minutes"
                  type="number"
                  min={0}
                  max={1440}
                  value={distractionMinutes}
                  onChange={(e) => setDistractionMinutes(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Input
                  aria-label="Distraction Description"
                  placeholder="What happened or how to prevent it next time?"
                  value={distractionDesc}
                  onChange={(e) => setDistractionDesc(e.target.value)}
                />
                <Button type="submit" variant="outline" disabled={busy || !trigger.trim()}>
                  Log distraction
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
                      {item.durationMinutes}m ({item.logDate})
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
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Daily Targets & Gradual Reduction Plans</CardTitle>
            <CardDescription>
              Configure daily screen time limits (FR-122) and multi-week reduction targets (FR-127).
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <form onSubmit={handleSetLimit} className="grid gap-2 sm:grid-cols-[1fr_110px_auto]">
              <Select
                aria-label="Limit Category"
                value={limitCategoryId}
                onChange={(e) => setLimitCategoryId(e.target.value)}
              >
                <option value="">All screen time (Daily total)</option>
                {wellbeing.categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </Select>
              <Input
                aria-label="Daily Limit Minutes"
                type="number"
                min={1}
                max={1440}
                value={dailyLimitMinutes}
                onChange={(e) => setDailyLimitMinutes(e.target.value)}
              />
              <Button type="submit" disabled={busy}>
                Set target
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
                          {limit.categoryName ?? 'All Screen Time'} — {limit.todayMinutes} /{' '}
                          {limit.dailyLimitMinutes} min today
                        </span>
                        <div className="flex items-center gap-1.5">
                          <Badge variant={limit.isExceeded ? 'destructive' : 'success'}>
                            {limit.isExceeded ? 'Exceeded' : 'On Target'}
                          </Badge>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => void deleteUsageLimit(limit.id)}
                          >
                            Remove
                          </Button>
                        </div>
                      </div>
                      <ProgressBar value={pct} label="Daily target usage" />
                    </div>
                  );
                })}
              </div>
            ) : null}

            <form onSubmit={handleCreatePlan} className="space-y-3 border-t pt-4">
              <div className="grid gap-2 sm:grid-cols-2">
                <Input
                  aria-label="Reduction Plan Title"
                  placeholder="Plan title (e.g., Cut Social Scrolling)"
                  value={planTitle}
                  onChange={(e) => setPlanTitle(e.target.value)}
                />
                <Select
                  aria-label="Reduction Plan Category"
                  value={planCategoryId}
                  onChange={(e) => setPlanCategoryId(e.target.value)}
                >
                  <option value="">All screen time</option>
                  {wellbeing.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Select>
                <div>
                  <label htmlFor="wb-plan-base" className="mb-1 block text-xs font-medium">
                    Baseline (min/day)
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
                    Target (min/day)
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
                    Target End Date
                  </label>
                  <Input
                    id="wb-plan-end"
                    type="date"
                    value={planEndDate}
                    onChange={(e) => setPlanEndDate(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="outline" disabled={busy || !planTitle.trim()}>
                  Create reduction plan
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
                        {plan.title} ({plan.categoryName ?? 'All'})
                      </p>
                      <p className="text-muted-foreground">
                        Baseline {plan.baselineMinutes}m → Target {plan.targetMinutes}m · Current
                        avg: {plan.currentDailyAverageMinutes}m/day · Until {plan.endDate}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Badge variant={plan.status === 'completed' ? 'success' : 'outline'}>
                        {plan.status}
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
                          Mark completed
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
          <CardTitle>Screen Time Records</CardTitle>
          <CardDescription>
            Every record clearly shows its source (<code>manual</code> / <code>imported</code> /{' '}
            <code>integration</code>) and measurement kind (<code>recorded</code> /{' '}
            <code>estimated</code>).
          </CardDescription>
        </CardHeader>
        <CardContent>
          {wellbeing.screenTimeLogs.length === 0 ? (
            <EmptyState
              title="No screen time records yet"
              description="Log an application session manually or import a CSV/JSON file above."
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
                      <Badge variant="outline">{log.durationMinutes}m</Badge>
                      <Badge variant={log.source === 'imported' ? 'warning' : 'default'}>
                        {log.source}
                      </Badge>
                      <Badge variant={log.measurementKind === 'estimated' ? 'warning' : 'success'}>
                        {log.measurementKind}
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
                    Delete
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
