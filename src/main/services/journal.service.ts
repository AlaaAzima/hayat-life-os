import { randomUUID } from 'node:crypto';
import type {
  GratitudeEntryView,
  IpcRequest,
  JournalEntryView,
  JournalOverview,
  PersonalNoteView,
  ReflectionReviewView,
} from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { AppError } from '../db/errors';
import type { FocusRepository } from '../repositories/focus.repository';
import type { HabitsRepository } from '../repositories/habits.repository';
import type { JournalRepository, PersonalNoteRow } from '../repositories/journal.repository';
import type { LifeRepository } from '../repositories/life.repository';
import type { TasksRepository } from '../repositories/tasks.repository';
import type { WellbeingRepository } from '../repositories/wellbeing.repository';
import { formatLocalIsoDate } from './date-utils';

function matchesSearch(
  searchLower: string,
  fields: ReadonlyArray<string | null | undefined>,
): boolean {
  if (!searchLower) {
    return true;
  }
  return fields.some((field) => field?.toLowerCase().includes(searchLower));
}

export class JournalService {
  constructor(
    private readonly repository: JournalRepository,
    private readonly lifeRepository: LifeRepository,
    private readonly tasksRepository: TasksRepository,
    private readonly focusRepository: FocusRepository,
    private readonly habitsRepository: HabitsRepository,
    private readonly wellbeingRepository: WellbeingRepository,
    private readonly getToday: () => string = () => formatLocalIsoDate(),
    private readonly getNow: () => Date = () => new Date(),
  ) {}

  getOverview(input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_GET_OVERVIEW> = {}): JournalOverview {
    const searchLower = input.search?.trim().toLowerCase() ?? '';
    const areas = new Map(this.lifeRepository.listAreas(true).map((a) => [a.id, a]));

    const allEntries = this.repository.listEntries();
    const entries = allEntries.filter((e) =>
      matchesSearch(searchLower, [e.title, e.content, e.dailyReflection, e.mood]),
    );

    const gratitudeEntries = this.repository
      .listGratitudeEntries()
      .filter((g) => matchesSearch(searchLower, [g.content, g.entryDate]));

    const reviews = this.repository
      .listReviews()
      .filter((r) => !input.reviewType || r.reviewType === input.reviewType)
      .filter((r) => matchesSearch(searchLower, [r.summary, r.wins, r.challenges, r.nextFocus]));

    const notes = this.repository
      .listNotes()
      .filter((n) => matchesSearch(searchLower, [n.title, n.content]))
      .map((n) => this.mapNoteToView(n, areas));

    const energyValues = allEntries
      .map((e) => e.energyLevel)
      .filter((v): v is number => typeof v === 'number');
    const averageEnergy =
      energyValues.length > 0
        ? Number((energyValues.reduce((sum, v) => sum + v, 0) / energyValues.length).toFixed(1))
        : null;
    const latestMood = allEntries.find((e) => e.mood !== null)?.mood ?? null;

    return {
      entries,
      gratitudeEntries,
      reviews,
      notes,
      summary: {
        totalEntries: allEntries.length,
        totalGratitudeEntries: this.repository.listGratitudeEntries().length,
        totalReviews: this.repository.listReviews().length,
        totalNotes: this.repository.listNotes().length,
        averageEnergy,
        latestMood,
      },
    };
  }

  createEntry(input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_CREATE_ENTRY>): JournalEntryView {
    const nowIso = this.getNow().toISOString();
    return this.repository.createEntry({
      id: randomUUID(),
      entryDate: input.entryDate ?? this.getToday(),
      title: input.title ?? '',
      content: input.content,
      mood: input.mood ?? null,
      energyLevel: input.energyLevel ?? null,
      dailyReflection: input.dailyReflection ?? '',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  updateEntry(input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_UPDATE_ENTRY>): JournalEntryView {
    const existing = this.repository.findEntryById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Journal entry does not exist.');
    }
    const updated = this.repository.updateEntry(existing.id, {
      ...(input.entryDate !== undefined ? { entryDate: input.entryDate } : {}),
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.content !== undefined ? { content: input.content } : {}),
      ...(input.mood !== undefined ? { mood: input.mood } : {}),
      ...(input.energyLevel !== undefined ? { energyLevel: input.energyLevel } : {}),
      ...(input.dailyReflection !== undefined ? { dailyReflection: input.dailyReflection } : {}),
      updatedAt: this.getNow().toISOString(),
    });
    if (!updated) {
      throw new AppError('NOT_FOUND', 'Journal entry does not exist.');
    }
    return updated;
  }

  deleteEntry(id: string): { id: string; deleted: true } {
    if (!this.repository.deleteEntry(id)) {
      throw new AppError('NOT_FOUND', 'Journal entry does not exist.');
    }
    return { id, deleted: true };
  }

  createGratitude(
    input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_CREATE_GRATITUDE>,
  ): GratitudeEntryView {
    const nowIso = this.getNow().toISOString();
    return this.repository.createGratitudeEntry({
      id: randomUUID(),
      entryDate: input.entryDate ?? this.getToday(),
      content: input.content,
      createdAt: nowIso,
    });
  }

  deleteGratitude(id: string): { id: string; deleted: true } {
    if (!this.repository.deleteGratitudeEntry(id)) {
      throw new AppError('NOT_FOUND', 'Gratitude entry does not exist.');
    }
    return { id, deleted: true };
  }

  createReview(input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_CREATE_REVIEW>): ReflectionReviewView {
    if (input.endDate < input.startDate) {
      throw new AppError('VALIDATION_ERROR', 'Review end date must be on or after start date.');
    }
    const nowIso = this.getNow().toISOString();
    return this.repository.createReview({
      id: randomUUID(),
      reviewType: input.reviewType,
      startDate: input.startDate,
      endDate: input.endDate,
      summary: input.summary,
      wins: input.wins ?? '',
      challenges: input.challenges ?? '',
      nextFocus: input.nextFocus ?? '',
      isAiGenerated: input.isAiGenerated ?? false,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  updateReview(input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_UPDATE_REVIEW>): ReflectionReviewView {
    const existing = this.repository.findReviewById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Reflection review does not exist.');
    }
    const updated = this.repository.updateReview(existing.id, {
      ...(input.summary !== undefined ? { summary: input.summary } : {}),
      ...(input.wins !== undefined ? { wins: input.wins } : {}),
      ...(input.challenges !== undefined ? { challenges: input.challenges } : {}),
      ...(input.nextFocus !== undefined ? { nextFocus: input.nextFocus } : {}),
      updatedAt: this.getNow().toISOString(),
    });
    if (!updated) {
      throw new AppError('NOT_FOUND', 'Reflection review does not exist.');
    }
    return updated;
  }

  deleteReview(id: string): { id: string; deleted: true } {
    if (!this.repository.deleteReview(id)) {
      throw new AppError('NOT_FOUND', 'Reflection review does not exist.');
    }
    return { id, deleted: true };
  }

  generateReviewDraft(
    input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_GENERATE_REVIEW_DRAFT>,
  ): ReflectionReviewView {
    if (input.endDate < input.startDate) {
      throw new AppError('VALIDATION_ERROR', 'Review end date must be on or after start date.');
    }

    const { reviewType, startDate, endDate } = input;
    const tasks = this.tasksRepository.listTasks();
    const completedTasks = tasks.filter(
      (t) =>
        t.status === 'completed' &&
        t.completedAt !== null &&
        formatLocalIsoDate(new Date(t.completedAt)) >= startDate &&
        formatLocalIsoDate(new Date(t.completedAt)) <= endDate,
    );
    const overdueOpenTasks = tasks.filter(
      (t) =>
        t.status !== 'completed' &&
        t.status !== 'cancelled' &&
        t.dueDate !== null &&
        t.dueDate < endDate,
    );

    const sessions = this.focusRepository.listSessions(500).filter((s) => {
      if (s.status !== 'completed') return false;
      const d = formatLocalIsoDate(new Date(s.startedAt));
      return d >= startDate && d <= endDate;
    });
    const focusMinutes = sessions.reduce((acc, s) => acc + s.durationMinutes, 0);

    const allHabits = this.habitsRepository.listHabits(true);
    const habitLogs = this.habitsRepository
      .listLogsByHabitIds(allHabits.map((h) => h.id))
      .filter((l) => l.logDate >= startDate && l.logDate <= endDate && l.completed);

    const journalInRange = this.repository
      .listEntries()
      .filter((e) => e.entryDate >= startDate && e.entryDate <= endDate);

    const screenLogs = this.wellbeingRepository
      .listScreenTimeLogs()
      .filter((l) => l.logDate >= startDate && l.logDate <= endDate);
    const screenMinutes = screenLogs.reduce((acc, l) => acc + l.durationMinutes, 0);

    const hasAnyData =
      completedTasks.length > 0 ||
      sessions.length > 0 ||
      habitLogs.length > 0 ||
      journalInRange.length > 0 ||
      screenLogs.length > 0;

    const summary = hasAnyData
      ? `${reviewType.toUpperCase()} review draft for ${startDate} to ${endDate} generated strictly from persisted records: ${completedTasks.length} task(s) completed, ${focusMinutes} focus minute(s) across ${sessions.length} session(s), ${habitLogs.length} habit check-in(s), ${journalInRange.length} journal note(s), and ${screenMinutes} logged screen-time minute(s).`
      : `${reviewType.toUpperCase()} review draft for ${startDate} to ${endDate}: no persisted activity logs were found in this period yet. Add tasks, focus sessions, habits, or journal entries to enrich future drafts.`;

    const wins =
      completedTasks.length > 0
        ? `Completed ${completedTasks.length} task(s): ${completedTasks
            .slice(0, 5)
            .map((t) => t.title)
            .join(', ')}.`
        : 'No completed tasks logged in this range yet.';

    const challenges =
      overdueOpenTasks.length > 0
        ? `${overdueOpenTasks.length} open task(s) past due before ${endDate}: ${overdueOpenTasks
            .slice(0, 4)
            .map((t) => t.title)
            .join(', ')}.`
        : 'No overdue tasks detected in this period.';

    const nextFocus =
      overdueOpenTasks.length > 0
        ? `Prioritize overdue items (${overdueOpenTasks[0]?.title ?? 'open backlog'}) and maintain daily habit check-ins.`
        : 'Keep building momentum on active goals and schedule focus blocks early in the week.';

    const nowIso = this.getNow().toISOString();
    return this.repository.createReview({
      id: randomUUID(),
      reviewType,
      startDate,
      endDate,
      summary,
      wins,
      challenges,
      nextFocus,
      isAiGenerated: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  createNote(input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_CREATE_NOTE>): PersonalNoteView {
    if (input.lifeAreaId) {
      const area = this.lifeRepository.findAreaById(input.lifeAreaId);
      if (!area) {
        throw new AppError('NOT_FOUND', 'Selected life area does not exist.');
      }
    }
    const nowIso = this.getNow().toISOString();
    const row = this.repository.createNote({
      id: randomUUID(),
      title: input.title,
      content: input.content,
      lifeAreaId: input.lifeAreaId ?? null,
      pinned: input.pinned ?? false,
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    const areas = new Map(this.lifeRepository.listAreas(true).map((a) => [a.id, a]));
    return this.mapNoteToView(row, areas);
  }

  updateNote(input: IpcRequest<typeof IPC_CHANNELS.JOURNAL_UPDATE_NOTE>): PersonalNoteView {
    const existing = this.repository.findNoteById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Personal note does not exist.');
    }
    if (input.lifeAreaId) {
      const area = this.lifeRepository.findAreaById(input.lifeAreaId);
      if (!area) {
        throw new AppError('NOT_FOUND', 'Selected life area does not exist.');
      }
    }
    const updated = this.repository.updateNote(existing.id, {
      ...(input.title !== undefined ? { title: input.title } : {}),
      ...(input.content !== undefined ? { content: input.content } : {}),
      ...(input.lifeAreaId !== undefined ? { lifeAreaId: input.lifeAreaId } : {}),
      ...(input.pinned !== undefined ? { pinned: input.pinned } : {}),
      updatedAt: this.getNow().toISOString(),
    });
    if (!updated) {
      throw new AppError('NOT_FOUND', 'Personal note does not exist.');
    }
    const areas = new Map(this.lifeRepository.listAreas(true).map((a) => [a.id, a]));
    return this.mapNoteToView(updated, areas);
  }

  deleteNote(id: string): { id: string; deleted: true } {
    if (!this.repository.deleteNote(id)) {
      throw new AppError('NOT_FOUND', 'Personal note does not exist.');
    }
    return { id, deleted: true };
  }

  private mapNoteToView(
    note: PersonalNoteRow,
    areas: ReadonlyMap<string, { readonly id: string; readonly name: string }>,
  ): PersonalNoteView {
    return {
      id: note.id,
      title: note.title,
      content: note.content,
      lifeAreaId: note.lifeAreaId,
      lifeAreaName: note.lifeAreaId ? (areas.get(note.lifeAreaId)?.name ?? null) : null,
      pinned: note.pinned,
      createdAt: note.createdAt,
      updatedAt: note.updatedAt,
    };
  }
}
