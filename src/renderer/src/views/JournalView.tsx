import { useState } from 'react';
import type { JournalMood, ReflectionReviewType } from '@shared/ipc/contracts';
import journalNotesImg from '@/assets/journal-notes.jpg';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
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

function addDays(isoDate: string, delta: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(dt.getUTCDate()).padStart(2, '0')}`;
}

export function JournalView(): React.JSX.Element {
  const {
    journal,
    journalSearch,
    lifeAreas,
    language,
    busy,
    setJournalSearch,
    createJournalEntry,
    deleteJournalEntry,
    createGratitudeEntry,
    deleteGratitudeEntry,
    createReflectionReview,
    deleteReflectionReview,
    generateReviewDraft,
    createPersonalNote,
    updatePersonalNote,
    deletePersonalNote,
  } = useHayatStore();

  const t = (en: string, ar: string): string => tr(language, en, ar);

  const today = formatToday();
  const [searchInput, setSearchInput] = useState(journalSearch);

  const [entryDate, setEntryDate] = useState(today);
  const [entryTitle, setEntryTitle] = useState('');
  const [entryContent, setEntryContent] = useState('');
  const [mood, setMood] = useState<JournalMood>('calm');
  const [energyLevel, setEnergyLevel] = useState('4');
  const [dailyReflection, setDailyReflection] = useState('');

  const [gratitudeDate, setGratitudeDate] = useState(today);
  const [gratitudeText, setGratitudeText] = useState('');

  const [reviewType, setReviewType] = useState<ReflectionReviewType>('weekly');
  const [reviewStart, setReviewStart] = useState(addDays(today, -6));
  const [reviewEnd, setReviewEnd] = useState(today);
  const [reviewSummary, setReviewSummary] = useState('');
  const [reviewWins, setReviewWins] = useState('');
  const [reviewChallenges, setReviewChallenges] = useState('');
  const [reviewNextFocus, setReviewNextFocus] = useState('');

  const [noteTitle, setNoteTitle] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [noteAreaId, setNoteAreaId] = useState('');
  const [notePinned, setNotePinned] = useState(false);

  if (!journal) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">
          {t('Journal & Reflection', 'اليوميات والتأمل')}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t('Loading journal records...', 'جارٍ تحميل سجلات اليوميات...')}
        </p>
      </div>
    );
  }

  async function handleSearch(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    await setJournalSearch(searchInput);
  }

  async function handleCreateEntry(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!entryContent.trim()) return;
    const ok = await createJournalEntry({
      entryDate,
      title: entryTitle.trim(),
      content: entryContent.trim(),
      mood,
      energyLevel: Number(energyLevel),
      dailyReflection: dailyReflection.trim(),
    });
    if (ok) {
      setEntryTitle('');
      setEntryContent('');
      setDailyReflection('');
    }
  }

  async function handleCreateGratitude(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!gratitudeText.trim()) return;
    const ok = await createGratitudeEntry({
      entryDate: gratitudeDate,
      content: gratitudeText.trim(),
    });
    if (ok) {
      setGratitudeText('');
    }
  }

  async function handleCreateReview(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!reviewSummary.trim()) return;
    const ok = await createReflectionReview({
      reviewType,
      startDate: reviewStart,
      endDate: reviewEnd,
      summary: reviewSummary.trim(),
      wins: reviewWins.trim(),
      challenges: reviewChallenges.trim(),
      nextFocus: reviewNextFocus.trim(),
    });
    if (ok) {
      setReviewSummary('');
      setReviewWins('');
      setReviewChallenges('');
      setReviewNextFocus('');
    }
  }

  async function handleGenerateDraft(): Promise<void> {
    await generateReviewDraft({
      reviewType,
      startDate: reviewStart,
      endDate: reviewEnd,
    });
  }

  async function handleCreateNote(event: React.FormEvent): Promise<void> {
    event.preventDefault();
    if (!noteTitle.trim() || !noteContent.trim()) return;
    const ok = await createPersonalNote({
      title: noteTitle.trim(),
      content: noteContent.trim(),
      lifeAreaId: noteAreaId || null,
      pinned: notePinned,
    });
    if (ok) {
      setNoteTitle('');
      setNoteContent('');
      setNotePinned(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 items-center gap-6 border-b border-border pb-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">
                {t('Journal & Reflection', 'اليوميات والتأمل')}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                {t(
                  'Capture daily entries, mood & energy check-ins, gratitude, periodic reviews, and personal notes.',
                  'دوّن مذكراتك اليومية، وتقييم المزاج والطاقة، والامتنان، والمراجعات الدورية، والملاحظات الشخصية.',
                )}
              </p>
            </div>

            <form onSubmit={handleSearch} className="flex items-center gap-2">
              <Input
                aria-label={t('Search journal and notes', 'ابحث في اليوميات والملاحظات')}
                placeholder={t(
                  'Search journal, gratitude, notes...',
                  'ابحث في اليوميات والامتنان والملاحظات...',
                )}
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-60"
              />
              <Button type="submit" variant="outline" disabled={busy}>
                {t('Search', 'بحث')}
              </Button>
            </form>
          </div>

          <dl className="grid grid-cols-2 gap-4 rounded-xl border border-border bg-card p-5 sm:grid-cols-4">
            <div>
              <dt className="text-xs text-muted-foreground">{t('Journal Entries', 'التدوينات')}</dt>
              <dd className="mt-0.5 text-xl font-semibold">{journal.summary.totalEntries}</dd>
              <dd className="text-[11px] text-muted-foreground">
                {t('Mood', 'المزاج')}:{' '}
                {journal.summary.latestMood
                  ? labelValue(language, journal.summary.latestMood)
                  : t('None', 'غير محدد')}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">
                {t('Average Energy', 'متوسط الطاقة')}
              </dt>
              <dd className="mt-0.5 text-xl font-semibold">
                {journal.summary.averageEnergy !== null
                  ? `${journal.summary.averageEnergy} / 5`
                  : '—'}
              </dd>
              <dd className="text-[11px] text-muted-foreground">
                {t('Logged check-ins', 'تسجيلات الحالة المسجّلة')}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">
                {t('Gratitude & Reviews', 'الامتنان والمراجعات')}
              </dt>
              <dd className="mt-0.5 text-xl font-semibold">
                {journal.summary.totalGratitudeEntries}
              </dd>
              <dd className="text-[11px] text-muted-foreground">
                {journal.summary.totalReviews} {t('periodic review(s)', 'مراجعة دورية')}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">
                {t('Personal Notes', 'الملاحظات الشخصية')}
              </dt>
              <dd className="mt-0.5 text-xl font-semibold">{journal.summary.totalNotes}</dd>
              <dd className="text-[11px] text-muted-foreground">
                {t('Evergreen ideas', 'أفكار وملاحظات دائمة')}
              </dd>
            </div>
          </dl>
        </div>

        <div className="hayat-paper-card overflow-hidden rounded-xl p-2 lg:col-span-4">
          <img
            src={journalNotesImg}
            alt={t(
              'Kraft stationery envelope with sage wax seal',
              'مظروف ورقي دافئ بختم شمعي هادئ',
            )}
            className="h-44 w-full rounded-lg object-cover"
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>
              {t('Daily Journal, Mood & Energy Check-in', 'اليومية ومتابعة المزاج والطاقة')}
            </CardTitle>
            <CardDescription>
              {t(
                'Supports dated entries, mood tags, energy rating (1–5), and daily reflection.',
                'يدعم التدوين المؤرخ، ووسوم المزاج، وتقييم الطاقة (1–5)، والتأمل اليومي.',
              )}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCreateEntry} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="jr-date" className="mb-1 block text-xs font-medium">
                    {t('Entry Date', 'تاريخ التدوينة')}
                  </label>
                  <Input
                    id="jr-date"
                    type="date"
                    value={entryDate}
                    onChange={(e) => setEntryDate(e.target.value)}
                  />
                </div>
                <div>
                  <label htmlFor="jr-mood" className="mb-1 block text-xs font-medium">
                    {t('Mood', 'المزاج')}
                  </label>
                  <Select
                    id="jr-mood"
                    value={mood}
                    onChange={(e) => setMood(e.target.value as JournalMood)}
                  >
                    <option value="energized">{t('Energized', 'نشيط ومقبل')}</option>
                    <option value="calm">{t('Calm', 'هادئ')}</option>
                    <option value="neutral">{t('Neutral', 'متوازن')}</option>
                    <option value="stressed">{t('Stressed', 'مضغوط')}</option>
                    <option value="tired">{t('Tired', 'متعب')}</option>
                  </Select>
                </div>
                <div>
                  <label htmlFor="jr-energy" className="mb-1 block text-xs font-medium">
                    {t('Energy (1–5)', 'الطاقة (1–5)')}
                  </label>
                  <Select
                    id="jr-energy"
                    value={energyLevel}
                    onChange={(e) => setEnergyLevel(e.target.value)}
                  >
                    <option value="5">{t('5 - Peak', '5 - ذروة النشاط')}</option>
                    <option value="4">{t('4 - High', '4 - طاقة عالية')}</option>
                    <option value="3">{t('3 - Steady', '3 - طاقة متزنة')}</option>
                    <option value="2">{t('2 - Low', '2 - طاقة منخفضة')}</option>
                    <option value="1">{t('1 - Drained', '1 - منهك')}</option>
                  </Select>
                </div>
              </div>
              <div>
                <label htmlFor="jr-title" className="mb-1 block text-xs font-medium">
                  {t('Title (optional)', 'العنوان (اختياري)')}
                </label>
                <Input
                  id="jr-title"
                  placeholder={t("Today's headline...", 'عنوان تدوينة اليوم...')}
                  value={entryTitle}
                  onChange={(e) => setEntryTitle(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="jr-content" className="mb-1 block text-xs font-medium">
                  {t('Journal Content', 'محتوى اليومية')}
                </label>
                <Textarea
                  id="jr-content"
                  rows={4}
                  placeholder={t(
                    'Write your thoughts, observations, or progress notes...',
                    'اكتب أفكارك، وملاحظاتك، أو ما أنجزته اليوم...',
                  )}
                  value={entryContent}
                  onChange={(e) => setEntryContent(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="jr-reflect" className="mb-1 block text-xs font-medium">
                  {t('Daily Reflection (optional)', 'خلاصة التأمل اليومي (اختياري)')}
                </label>
                <Input
                  id="jr-reflect"
                  placeholder={t(
                    'Key takeaway or adjustment for tomorrow...',
                    'أهم درس أو تعديل للغد...',
                  )}
                  value={dailyReflection}
                  onChange={(e) => setDailyReflection(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={busy || !entryContent.trim()}>
                {t('Save journal entry', 'حفظ التدوينة')}
              </Button>
            </form>

            <div className="space-y-2 border-t pt-4">
              {journal.entries.length === 0 ? (
                <EmptyState
                  title={t('No journal entries yet', 'لا توجد تدوينات بعد')}
                  description={t(
                    'Write your first daily check-in above.',
                    'اكتب أول تدوينة يومية لك من النموذج أعلاه.',
                  )}
                />
              ) : (
                journal.entries.map((entry) => (
                  <div key={entry.id} className="space-y-1.5 rounded-lg border p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{entry.title || entry.entryDate}</span>
                        <Badge variant="outline">{entry.entryDate}</Badge>
                        {entry.mood ? (
                          <Badge variant="outline">{labelValue(language, entry.mood)}</Badge>
                        ) : null}
                        {entry.energyLevel !== null ? (
                          <Badge variant="success">
                            {t('Energy', 'الطاقة')} {entry.energyLevel}/5
                          </Badge>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void deleteJournalEntry(entry.id)}
                      >
                        {t('Delete', 'حذف')}
                      </Button>
                    </div>
                    <p className="whitespace-pre-wrap text-xs text-muted-foreground">
                      {entry.content}
                    </p>
                    {entry.dailyReflection ? (
                      <p className="text-xs italic text-foreground">
                        {t('Reflection:', 'تأمل:')} {entry.dailyReflection}
                      </p>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>{t('Gratitude Journal', 'سجل الامتنان')}</CardTitle>
              <CardDescription>
                {t(
                  'Record things you appreciate each day (FR-144).',
                  'دوّن النعم والمواقف التي تشعر بالامتنان لها يومياً (FR-144).',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleCreateGratitude} className="flex flex-wrap items-end gap-2">
                <Input
                  aria-label={t('Gratitude Date', 'تاريخ الامتنان')}
                  type="date"
                  value={gratitudeDate}
                  onChange={(e) => setGratitudeDate(e.target.value)}
                  className="w-40"
                />
                <Input
                  aria-label={t('Gratitude Entry', 'عبارة الامتنان')}
                  placeholder={t('Something you are grateful for today...', 'شيء ممتنّ له اليوم...')}
                  value={gratitudeText}
                  onChange={(e) => setGratitudeText(e.target.value)}
                  className="flex-1 min-w-[180px]"
                />
                <Button type="submit" disabled={busy || !gratitudeText.trim()}>
                  {t('Add gratitude', 'إضافة امتنان')}
                </Button>
              </form>

              {journal.gratitudeEntries.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {t('No gratitude entries yet.', 'لا توجد تدوينات امتنان بعد.')}
                </p>
              ) : (
                <div className="space-y-2">
                  {journal.gratitudeEntries.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-md border px-3 py-2 text-xs"
                    >
                      <div>
                        <span className="font-medium text-muted-foreground">
                          {item.entryDate}:{' '}
                        </span>
                        <span>{item.content}</span>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void deleteGratitudeEntry(item.id)}
                      >
                        {t('Remove', 'إزالة')}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t('Personal Notes & Ideas', 'الملاحظات الشخصية والأفكار')}</CardTitle>
              <CardDescription>
                {t(
                  'Capture evergreen ideas and notes (FR-149).',
                  'احفظ أفكارك وملاحظاتك المتجددة (FR-149).',
                )}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleCreateNote} className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    aria-label={t('Note Title', 'عنوان الملاحظة')}
                    placeholder={t('Idea or note title...', 'عنوان الفكرة أو الملاحظة...')}
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                  />
                  <Select
                    aria-label={t('Note Life Area', 'مجال الحياة للملاحظة')}
                    value={noteAreaId}
                    onChange={(e) => setNoteAreaId(e.target.value)}
                  >
                    <option value="">{t('No life area', 'بدون مجال حياة')}</option>
                    {lifeAreas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <Textarea
                  aria-label={t('Note Content', 'محتوى الملاحظة')}
                  rows={3}
                  placeholder={t('Write your note or idea...', 'اكتب ملاحظتك أو فكرتك...')}
                  value={noteContent}
                  onChange={(e) => setNoteContent(e.target.value)}
                />
                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-xs">
                    <input
                      type="checkbox"
                      checked={notePinned}
                      onChange={(e) => setNotePinned(e.target.checked)}
                    />
                    {t('Pin note to top', 'تثبيت الملاحظة في الأعلى')}
                  </label>
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={busy || !noteTitle.trim() || !noteContent.trim()}
                  >
                    {t('Save note', 'حفظ الملاحظة')}
                  </Button>
                </div>
              </form>

              {journal.notes.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  {t('No personal notes yet.', 'لا توجد ملاحظات شخصية بعد.')}
                </p>
              ) : (
                <div className="space-y-2">
                  {journal.notes.map((note) => (
                    <div key={note.id} className="space-y-1 rounded-md border p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-sm">{note.title}</span>
                          {note.pinned ? (
                            <Badge variant="success">{t('Pinned', 'مثبتة')}</Badge>
                          ) : null}
                          {note.lifeAreaName ? (
                            <Badge variant="outline">{note.lifeAreaName}</Badge>
                          ) : null}
                        </div>
                        <div className="flex gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() =>
                              void updatePersonalNote({ id: note.id, pinned: !note.pinned })
                            }
                          >
                            {note.pinned ? t('Unpin', 'إلغاء التثبيت') : t('Pin', 'تثبيت')}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => void deletePersonalNote(note.id)}
                          >
                            {t('Delete', 'حذف')}
                          </Button>
                        </div>
                      </div>
                      <p className="whitespace-pre-wrap text-muted-foreground">{note.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {t(
              'Periodic Reviews (Weekly, Monthly, Quarterly, Annual)',
              'المراجعات الدورية (أسبوعية، شهرية، ربع سنوية، سنوية)',
            )}
          </CardTitle>
          <CardDescription>
            {t(
              'Write structured reviews or synthesize a transparent draft directly from persisted SQLite metrics (FR-146 – FR-150).',
              'اكتب مراجعات منظّمة أو أنشئ مسودة شفافة مباشرةً من بياناتك الفعلية المحفوظة في قاعدة البيانات (FR-146 – FR-150).',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="rv-type" className="mb-1 block text-xs font-medium">
                {t('Review Period', 'فترة المراجعة')}
              </label>
              <Select
                id="rv-type"
                value={reviewType}
                onChange={(e) => setReviewType(e.target.value as ReflectionReviewType)}
              >
                <option value="weekly">{t('Weekly', 'أسبوعية')}</option>
                <option value="monthly">{t('Monthly', 'شهرية')}</option>
                <option value="quarterly">{t('Quarterly', 'ربع سنوية')}</option>
                <option value="annual">{t('Annual', 'سنوية')}</option>
              </Select>
            </div>
            <div>
              <label htmlFor="rv-start" className="mb-1 block text-xs font-medium">
                {t('Start Date', 'تاريخ البداية')}
              </label>
              <Input
                id="rv-start"
                type="date"
                value={reviewStart}
                onChange={(e) => setReviewStart(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="rv-end" className="mb-1 block text-xs font-medium">
                {t('End Date', 'تاريخ النهاية')}
              </label>
              <Input
                id="rv-end"
                type="date"
                value={reviewEnd}
                onChange={(e) => setReviewEnd(e.target.value)}
              />
            </div>
            <div className="flex items-end">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void handleGenerateDraft()}
                className="w-full"
              >
                {t('Generate review draft', 'توليد مسودة مراجعة')}
              </Button>
            </div>
          </div>

          <form onSubmit={handleCreateReview} className="space-y-3 border-t pt-4">
            <Textarea
              aria-label={t('Review Summary', 'ملخص المراجعة')}
              rows={3}
              placeholder={t(
                'Write overall period review summary...',
                'اكتب الملخص العام لهذه الفترة...',
              )}
              value={reviewSummary}
              onChange={(e) => setReviewSummary(e.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                aria-label={t('Review Wins', 'إنجازات الفترة')}
                placeholder={t('Wins & highlights...', 'الإنجازات وأبرز النقاط...')}
                value={reviewWins}
                onChange={(e) => setReviewWins(e.target.value)}
              />
              <Input
                aria-label={t('Review Challenges', 'تحديات الفترة')}
                placeholder={t('Bottlenecks or challenges...', 'العقبات أو التحديات...')}
                value={reviewChallenges}
                onChange={(e) => setReviewChallenges(e.target.value)}
              />
              <Input
                aria-label={t('Review Next Focus', 'التركيز القادم')}
                placeholder={t('Next period focus...', 'التركيز في الفترة القادمة...')}
                value={reviewNextFocus}
                onChange={(e) => setReviewNextFocus(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={busy || !reviewSummary.trim()}>
              {t('Save review', 'حفظ المراجعة')}
            </Button>
          </form>

          {journal.reviews.length === 0 ? (
            <EmptyState
              title={t('No periodic reviews yet', 'لا توجد مراجعات دورية بعد')}
              description={t(
                'Write a review manually or click Generate review draft to synthesize your stored tasks, focus sessions, and habits.',
                'اكتب مراجعة يدوياً أو اضغط «توليد مسودة مراجعة» لتجميع خلاصة مهامك وجلسات تركيزك وعاداتك المحفوظة.',
              )}
            />
          ) : (
            <div className="space-y-3">
              {journal.reviews.map((review) => (
                <div key={review.id} className="space-y-2 rounded-lg border p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default" className="uppercase">
                        {labelValue(language, review.reviewType)}
                      </Badge>
                      <span className="font-medium">
                        {review.startDate} → {review.endDate}
                      </span>
                      {review.isAiGenerated ? (
                        <Badge variant="outline">
                          {t('AI Data Draft', 'مسودة مستخلصة من البيانات')}
                        </Badge>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void deleteReflectionReview(review.id)}
                    >
                      {t('Delete', 'حذف')}
                    </Button>
                  </div>
                  <p className="text-xs">{review.summary}</p>
                  {review.wins ? (
                    <p className="text-xs text-muted-foreground">
                      <strong>{t('Wins:', 'الإنجازات:')}</strong> {review.wins}
                    </p>
                  ) : null}
                  {review.challenges ? (
                    <p className="text-xs text-muted-foreground">
                      <strong>{t('Challenges:', 'التحديات:')}</strong> {review.challenges}
                    </p>
                  ) : null}
                  {review.nextFocus ? (
                    <p className="text-xs text-muted-foreground">
                      <strong>{t('Next Focus:', 'التركيز القادم:')}</strong> {review.nextFocus}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
