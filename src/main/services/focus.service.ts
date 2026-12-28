import { randomUUID } from 'node:crypto';
import type { FocusSessionDetail, FocusStateResponse, IpcRequest } from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { AppError } from '../db/errors';
import type { FocusRepository, FocusSessionRow } from '../repositories/focus.repository';
import type { TasksRepository } from '../repositories/tasks.repository';
import { formatLocalIsoDate } from './date-utils';

export class FocusService {
  constructor(
    private readonly focusRepository: FocusRepository,
    private readonly tasksRepository: TasksRepository,
    private readonly getToday: () => string = () => formatLocalIsoDate(),
    private readonly getNow: () => Date = () => new Date(),
  ) {}

  private hydrateSessions(rows: readonly FocusSessionRow[]): FocusSessionDetail[] {
    if (rows.length === 0) {
      return [];
    }
    const sessionIds = rows.map((row) => row.id);
    const interruptions = this.focusRepository.listInterruptionsBySessionIds(sessionIds);
    const tasksById = new Map(this.tasksRepository.listTasks().map((task) => [task.id, task]));

    return rows.map((row) => {
      const task = row.taskId ? tasksById.get(row.taskId) : undefined;
      return {
        ...row,
        taskTitle: task?.title ?? null,
        taskEstimatedMinutes: task?.estimatedMinutes ?? null,
        taskActualMinutes: task?.actualMinutes ?? null,
        interruptions: interruptions.filter((item) => item.sessionId === row.id),
      };
    });
  }

  private getSessionDetailOrThrow(id: string): FocusSessionDetail {
    const row = this.focusRepository.findSessionById(id);
    if (!row) {
      throw new AppError('NOT_FOUND', 'Focus session not found.');
    }
    const [detail] = this.hydrateSessions([row]);
    if (!detail) {
      throw new AppError('NOT_FOUND', 'Focus session not found.');
    }
    return detail;
  }

  getState(input: IpcRequest<typeof IPC_CHANNELS.FOCUS_GET_STATE> = {}): FocusStateResponse {
    const targetDate = input.date ?? this.getToday();
    const limit = input.limit ?? 50;
    const rows = this.focusRepository.listSessions(limit);
    const hydrated = this.hydrateSessions(rows);
    const currentRow = this.focusRepository.findCurrentOpenSession();
    const currentSession = currentRow ? (this.hydrateSessions([currentRow])[0] ?? null) : null;

    const todaySessions = hydrated.filter(
      (session) =>
        formatLocalIsoDate(new Date(session.startedAt)) === targetDate ||
        session.startedAt.slice(0, 10) === targetDate,
    );
    const todayMinutes = todaySessions.reduce((sum, s) => sum + s.durationMinutes, 0);
    const todayInterruptionCount = todaySessions.reduce(
      (sum, s) => sum + s.interruptions.length,
      0,
    );

    return {
      currentSession,
      sessions: hydrated,
      todayMinutes,
      todaySessionCount: todaySessions.length,
      todayInterruptionCount,
    };
  }

  startSession(input: IpcRequest<typeof IPC_CHANNELS.FOCUS_START> = {}): FocusSessionDetail {
    const existingOpen = this.focusRepository.findCurrentOpenSession();
    if (existingOpen) {
      throw new AppError(
        'VALIDATION_ERROR',
        'A focus session is already active or paused. Stop it before starting a new one.',
      );
    }

    let resolvedTitle = input.title?.trim() ?? '';
    if (input.taskId) {
      const task = this.tasksRepository.findTaskById(input.taskId);
      if (!task) {
        throw new AppError('VALIDATION_ERROR', 'Selected task does not exist.');
      }
      if (!resolvedTitle) {
        resolvedTitle = task.title;
      }
      if (task.status === 'inbox' || task.status === 'pending' || task.status === 'scheduled') {
        const nowIso = this.getNow().toISOString();
        this.tasksRepository.updateTask(
          task.id,
          { status: 'in_progress', updatedAt: nowIso },
          {
            historyEntry: {
              id: randomUUID(),
              taskId: task.id,
              oldStatus: task.status,
              newStatus: 'in_progress',
              oldDueDate: task.dueDate,
              newDueDate: task.dueDate,
              reason: 'Focus session started',
              createdAt: nowIso,
            },
          },
        );
      }
    }

    const nowIso = this.getNow().toISOString();
    const created = this.focusRepository.createSession({
      id: randomUUID(),
      taskId: input.taskId ?? null,
      title: resolvedTitle || 'Focus Session',
      targetMinutes: input.targetMinutes ?? 25,
      startedAt: nowIso,
      lastResumedAt: nowIso,
      pausedAt: null,
      endedAt: null,
      accumulatedSeconds: 0,
      durationMinutes: 0,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    return this.getSessionDetailOrThrow(created.id);
  }

  pauseSession(sessionId: string): FocusSessionDetail {
    const existing = this.focusRepository.findSessionById(sessionId);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Focus session not found.');
    }
    if (existing.status !== 'active') {
      throw new AppError('VALIDATION_ERROR', 'Only an active focus session can be paused.');
    }

    const now = this.getNow();
    const nowIso = now.toISOString();
    const resumeBase = existing.lastResumedAt ?? existing.startedAt;
    const elapsedSinceResume = Math.max(
      0,
      Math.floor((now.getTime() - new Date(resumeBase).getTime()) / 1000),
    );
    const totalSeconds = existing.accumulatedSeconds + elapsedSinceResume;

    this.focusRepository.updateSession(sessionId, {
      status: 'paused',
      pausedAt: nowIso,
      accumulatedSeconds: totalSeconds,
      durationMinutes: Math.floor(totalSeconds / 60),
      updatedAt: nowIso,
    });

    return this.getSessionDetailOrThrow(sessionId);
  }

  resumeSession(sessionId: string): FocusSessionDetail {
    const existing = this.focusRepository.findSessionById(sessionId);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Focus session not found.');
    }
    if (existing.status !== 'paused') {
      throw new AppError('VALIDATION_ERROR', 'Only a paused focus session can be resumed.');
    }

    const nowIso = this.getNow().toISOString();
    this.focusRepository.updateSession(sessionId, {
      status: 'active',
      lastResumedAt: nowIso,
      pausedAt: null,
      updatedAt: nowIso,
    });

    return this.getSessionDetailOrThrow(sessionId);
  }

  stopSession(input: IpcRequest<typeof IPC_CHANNELS.FOCUS_STOP>): FocusSessionDetail {
    const existing = this.focusRepository.findSessionById(input.sessionId);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Focus session not found.');
    }
    if (existing.status !== 'active' && existing.status !== 'paused') {
      throw new AppError('VALIDATION_ERROR', 'Focus session is already closed.');
    }

    const now = this.getNow();
    const nowIso = now.toISOString();
    let totalSeconds = existing.accumulatedSeconds;
    if (existing.status === 'active') {
      const resumeBase = existing.lastResumedAt ?? existing.startedAt;
      const elapsedSinceResume = Math.max(
        0,
        Math.floor((now.getTime() - new Date(resumeBase).getTime()) / 1000),
      );
      totalSeconds += elapsedSinceResume;
    }

    const outcome = input.outcome ?? 'completed';
    const durationMinutes = totalSeconds > 0 ? Math.max(1, Math.round(totalSeconds / 60)) : 0;

    this.focusRepository.updateSession(existing.id, {
      status: outcome,
      endedAt: nowIso,
      pausedAt: null,
      accumulatedSeconds: totalSeconds,
      durationMinutes,
      updatedAt: nowIso,
    });

    if (existing.taskId && durationMinutes > 0) {
      const task = this.tasksRepository.findTaskById(existing.taskId);
      if (task) {
        this.tasksRepository.updateTask(task.id, {
          actualMinutes: task.actualMinutes + durationMinutes,
          updatedAt: nowIso,
        });
      }
    }

    return this.getSessionDetailOrThrow(existing.id);
  }

  logInterruption(
    input: IpcRequest<typeof IPC_CHANNELS.FOCUS_LOG_INTERRUPTION>,
  ): FocusSessionDetail {
    const existing = this.focusRepository.findSessionById(input.sessionId);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Focus session not found.');
    }
    const nowIso = this.getNow().toISOString();
    this.focusRepository.addInterruption({
      id: randomUUID(),
      sessionId: input.sessionId,
      kind: input.kind,
      reason: input.reason.trim(),
      occurredAt: nowIso,
    });

    return this.getSessionDetailOrThrow(input.sessionId);
  }
}
