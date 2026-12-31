import { useState } from 'react';
import type { JournalMood, ReflectionReviewType } from '@shared/ipc/contracts';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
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
        <h1 className="text-2xl font-semibold tracking-tight">Journal & Reflection</h1>
        <p className="text-sm text-muted-foreground">Loading journal records...</p>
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Journal & Reflection</h1>
          <p className="text-sm text-muted-foreground">
            Capture daily entries, mood & energy check-ins, gratitude, periodic reviews, and
            personal notes.
          </p>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2">
          <Input
            aria-label="Search journal and notes"
            placeholder="Search journal, gratitude, notes..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            className="w-64"
          />
          <Button type="submit" variant="outline" disabled={busy}>
            Search
          </Button>
        </form>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Journal Entries</CardDescription>
            <CardTitle className="text-2xl">{journal.summary.totalEntries}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Latest mood: {journal.summary.latestMood ?? 'None logged'}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Average Energy</CardDescription>
            <CardTitle className="text-2xl">
              {journal.summary.averageEnergy !== null
                ? `${journal.summary.averageEnergy} / 5`
                : '—'}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Across logged energy check-ins
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Gratitude & Reviews</CardDescription>
            <CardTitle className="text-2xl">{journal.summary.totalGratitudeEntries}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Gratitude items · {journal.summary.totalReviews} periodic review(s)
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Personal Notes & Ideas</CardDescription>
            <CardTitle className="text-2xl">{journal.summary.totalNotes}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Linked optionally to Life Areas
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Daily Journal, Mood & Energy Check-in</CardTitle>
            <CardDescription>
              Supports dated entries, mood tags, energy rating (1–5), and daily reflection.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleCreateEntry} className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="jr-date" className="mb-1 block text-xs font-medium">
                    Entry Date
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
                    Mood
                  </label>
                  <Select
                    id="jr-mood"
                    value={mood}
                    onChange={(e) => setMood(e.target.value as JournalMood)}
                  >
                    <option value="energized">Energized</option>
                    <option value="calm">Calm</option>
                    <option value="neutral">Neutral</option>
                    <option value="stressed">Stressed</option>
                    <option value="tired">Tired</option>
                  </Select>
                </div>
                <div>
                  <label htmlFor="jr-energy" className="mb-1 block text-xs font-medium">
                    Energy (1–5)
                  </label>
                  <Select
                    id="jr-energy"
                    value={energyLevel}
                    onChange={(e) => setEnergyLevel(e.target.value)}
                  >
                    <option value="5">5 - Peak</option>
                    <option value="4">4 - High</option>
                    <option value="3">3 - Steady</option>
                    <option value="2">2 - Low</option>
                    <option value="1">1 - Drained</option>
                  </Select>
                </div>
              </div>
              <div>
                <label htmlFor="jr-title" className="mb-1 block text-xs font-medium">
                  Title (optional)
                </label>
                <Input
                  id="jr-title"
                  placeholder="Today's headline..."
                  value={entryTitle}
                  onChange={(e) => setEntryTitle(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="jr-content" className="mb-1 block text-xs font-medium">
                  Journal Content
                </label>
                <Textarea
                  id="jr-content"
                  rows={4}
                  placeholder="Write your thoughts, observations, or progress notes..."
                  value={entryContent}
                  onChange={(e) => setEntryContent(e.target.value)}
                />
              </div>
              <div>
                <label htmlFor="jr-reflect" className="mb-1 block text-xs font-medium">
                  Daily Reflection (optional)
                </label>
                <Input
                  id="jr-reflect"
                  placeholder="Key takeaway or adjustment for tomorrow..."
                  value={dailyReflection}
                  onChange={(e) => setDailyReflection(e.target.value)}
                />
              </div>
              <Button type="submit" disabled={busy || !entryContent.trim()}>
                Save journal entry
              </Button>
            </form>

            <div className="space-y-2 border-t pt-4">
              {journal.entries.length === 0 ? (
                <EmptyState
                  title="No journal entries yet"
                  description="Write your first daily check-in above."
                />
              ) : (
                journal.entries.map((entry) => (
                  <div key={entry.id} className="space-y-1.5 rounded-lg border p-3 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-medium">{entry.title || entry.entryDate}</span>
                        <Badge variant="outline">{entry.entryDate}</Badge>
                        {entry.mood ? <Badge variant="outline">{entry.mood}</Badge> : null}
                        {entry.energyLevel !== null ? (
                          <Badge variant="success">Energy {entry.energyLevel}/5</Badge>
                        ) : null}
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => void deleteJournalEntry(entry.id)}
                      >
                        Delete
                      </Button>
                    </div>
                    <p className="whitespace-pre-wrap text-xs text-muted-foreground">
                      {entry.content}
                    </p>
                    {entry.dailyReflection ? (
                      <p className="text-xs italic text-foreground">
                        Reflection: {entry.dailyReflection}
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
              <CardTitle>Gratitude Journal</CardTitle>
              <CardDescription>Record things you appreciate each day (FR-144).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleCreateGratitude} className="flex flex-wrap items-end gap-2">
                <Input
                  aria-label="Gratitude Date"
                  type="date"
                  value={gratitudeDate}
                  onChange={(e) => setGratitudeDate(e.target.value)}
                  className="w-40"
                />
                <Input
                  aria-label="Gratitude Entry"
                  placeholder="Something you are grateful for today..."
                  value={gratitudeText}
                  onChange={(e) => setGratitudeText(e.target.value)}
                  className="flex-1 min-w-[180px]"
                />
                <Button type="submit" disabled={busy || !gratitudeText.trim()}>
                  Add gratitude
                </Button>
              </form>

              {journal.gratitudeEntries.length === 0 ? (
                <p className="text-xs text-muted-foreground">No gratitude entries yet.</p>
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
                        Remove
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Personal Notes & Ideas</CardTitle>
              <CardDescription>Capture evergreen ideas and notes (FR-149).</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form onSubmit={handleCreateNote} className="space-y-3">
                <div className="grid gap-2 sm:grid-cols-2">
                  <Input
                    aria-label="Note Title"
                    placeholder="Idea or note title..."
                    value={noteTitle}
                    onChange={(e) => setNoteTitle(e.target.value)}
                  />
                  <Select
                    aria-label="Note Life Area"
                    value={noteAreaId}
                    onChange={(e) => setNoteAreaId(e.target.value)}
                  >
                    <option value="">No life area</option>
                    {lifeAreas.map((area) => (
                      <option key={area.id} value={area.id}>
                        {area.name}
                      </option>
                    ))}
                  </Select>
                </div>
                <Textarea
                  aria-label="Note Content"
                  rows={3}
                  placeholder="Write your note or idea..."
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
                    Pin note to top
                  </label>
                  <Button
                    type="submit"
                    variant="outline"
                    disabled={busy || !noteTitle.trim() || !noteContent.trim()}
                  >
                    Save note
                  </Button>
                </div>
              </form>

              {journal.notes.length === 0 ? (
                <p className="text-xs text-muted-foreground">No personal notes yet.</p>
              ) : (
                <div className="space-y-2">
                  {journal.notes.map((note) => (
                    <div key={note.id} className="space-y-1 rounded-md border p-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-sm">{note.title}</span>
                          {note.pinned ? <Badge variant="success">Pinned</Badge> : null}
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
                            {note.pinned ? 'Unpin' : 'Pin'}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={busy}
                            onClick={() => void deletePersonalNote(note.id)}
                          >
                            Delete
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
          <CardTitle>Periodic Reviews (Weekly, Monthly, Quarterly, Annual)</CardTitle>
          <CardDescription>
            Write structured reviews or synthesize a transparent draft directly from persisted
            SQLite metrics (FR-146 – FR-150).
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-4">
            <div>
              <label htmlFor="rv-type" className="mb-1 block text-xs font-medium">
                Review Period
              </label>
              <Select
                id="rv-type"
                value={reviewType}
                onChange={(e) => setReviewType(e.target.value as ReflectionReviewType)}
              >
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
                <option value="quarterly">Quarterly</option>
                <option value="annual">Annual</option>
              </Select>
            </div>
            <div>
              <label htmlFor="rv-start" className="mb-1 block text-xs font-medium">
                Start Date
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
                End Date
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
                Generate review draft
              </Button>
            </div>
          </div>

          <form onSubmit={handleCreateReview} className="space-y-3 border-t pt-4">
            <Textarea
              aria-label="Review Summary"
              rows={3}
              placeholder="Write overall period review summary..."
              value={reviewSummary}
              onChange={(e) => setReviewSummary(e.target.value)}
            />
            <div className="grid gap-3 sm:grid-cols-3">
              <Input
                aria-label="Review Wins"
                placeholder="Wins & highlights..."
                value={reviewWins}
                onChange={(e) => setReviewWins(e.target.value)}
              />
              <Input
                aria-label="Review Challenges"
                placeholder="Bottlenecks or challenges..."
                value={reviewChallenges}
                onChange={(e) => setReviewChallenges(e.target.value)}
              />
              <Input
                aria-label="Review Next Focus"
                placeholder="Next period focus..."
                value={reviewNextFocus}
                onChange={(e) => setReviewNextFocus(e.target.value)}
              />
            </div>
            <Button type="submit" disabled={busy || !reviewSummary.trim()}>
              Save review
            </Button>
          </form>

          {journal.reviews.length === 0 ? (
            <EmptyState
              title="No periodic reviews yet"
              description="Write a review manually or click Generate review draft to synthesize your stored tasks, focus sessions, and habits."
            />
          ) : (
            <div className="space-y-3">
              {journal.reviews.map((review) => (
                <div key={review.id} className="space-y-2 rounded-lg border p-4 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="default" className="uppercase">
                        {review.reviewType}
                      </Badge>
                      <span className="font-medium">
                        {review.startDate} → {review.endDate}
                      </span>
                      {review.isAiGenerated ? <Badge variant="outline">AI Data Draft</Badge> : null}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => void deleteReflectionReview(review.id)}
                    >
                      Delete
                    </Button>
                  </div>
                  <p className="text-xs">{review.summary}</p>
                  {review.wins ? (
                    <p className="text-xs text-muted-foreground">
                      <strong>Wins:</strong> {review.wins}
                    </p>
                  ) : null}
                  {review.challenges ? (
                    <p className="text-xs text-muted-foreground">
                      <strong>Challenges:</strong> {review.challenges}
                    </p>
                  ) : null}
                  {review.nextFocus ? (
                    <p className="text-xs text-muted-foreground">
                      <strong>Next Focus:</strong> {review.nextFocus}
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
