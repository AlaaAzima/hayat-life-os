import { randomUUID } from 'node:crypto';
import type { GoalDetail, IpcRequest } from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { AppError } from '../db/errors';
import type { GoalRow, GoalsRepository } from '../repositories/goals.repository';
import type { LifeRepository } from '../repositories/life.repository';
import { formatLocalIsoDate } from './date-utils';

export class GoalsService {
  constructor(
    private readonly goalsRepository: GoalsRepository,
    private readonly lifeRepository: LifeRepository,
    private readonly getToday: () => string = () => formatLocalIsoDate(),
  ) {}

  private hydrateGoals(rows: readonly GoalRow[]): GoalDetail[] {
    if (rows.length === 0) {
      return [];
    }
    const goalIds = rows.map((row) => row.id);
    const areasById = new Map(
      this.lifeRepository.listAreas(true).map((area) => [area.id, area.name]),
    );
    const milestones = this.goalsRepository.listMilestonesByGoalIds(goalIds);
    const linkedProjects = this.goalsRepository.listLinkedProjectsByGoalIds(goalIds);
    const today = this.getToday();

    return rows.map((row) => {
      const rowMilestones = milestones.filter((m) => m.goalId === row.id);
      const rowProjects = linkedProjects
        .filter((link) => link.goalId === row.id)
        .map((link) => ({
          id: link.projectId,
          title: link.projectTitle,
          status: link.projectStatus,
        }));
      const isDelayed =
        row.status === 'active' && row.targetDate !== null && row.targetDate < today;

      return {
        ...row,
        lifeAreaName: areasById.get(row.lifeAreaId) ?? 'Unknown',
        isDelayed,
        milestones: rowMilestones,
        linkedProjects: rowProjects,
      };
    });
  }

  private getGoalDetailOrThrow(id: string): GoalDetail {
    const goal = this.goalsRepository.findGoalById(id);
    if (!goal) {
      throw new AppError('NOT_FOUND', 'Goal not found.');
    }
    const [detail] = this.hydrateGoals([goal]);
    if (!detail) {
      throw new AppError('NOT_FOUND', 'Goal not found.');
    }
    return detail;
  }

  private syncProgressFromMilestones(goalId: string): void {
    const goal = this.goalsRepository.findGoalById(goalId);
    if (!goal) {
      return;
    }
    const milestones = this.goalsRepository.listMilestonesByGoalIds([goalId]);
    if (milestones.length === 0) {
      return;
    }
    const completed = milestones.filter((m) => m.status === 'completed').length;
    const progress = Math.round((completed / milestones.length) * 100);
    this.goalsRepository.updateGoal(goalId, {
      progress,
      updatedAt: new Date().toISOString(),
    });
  }

  listGoals(filter: IpcRequest<typeof IPC_CHANNELS.GOALS_LIST> = {}): { goals: GoalDetail[] } {
    const rows = this.goalsRepository.listGoals(filter);
    return { goals: this.hydrateGoals(rows) };
  }

  createGoal(input: IpcRequest<typeof IPC_CHANNELS.GOALS_CREATE>): GoalDetail {
    const area = this.lifeRepository.findAreaById(input.lifeAreaId);
    if (!area) {
      throw new AppError('VALIDATION_ERROR', 'Every goal must belong to an existing life area.');
    }
    if (area.status === 'archived') {
      throw new AppError('VALIDATION_ERROR', 'Cannot assign a new goal to an archived life area.');
    }

    const now = new Date().toISOString();
    const created = this.goalsRepository.createGoal({
      id: randomUUID(),
      lifeAreaId: input.lifeAreaId,
      title: input.title.trim(),
      description: input.description?.trim() ?? '',
      horizon: input.horizon ?? 'quarterly',
      priority: input.priority ?? 'medium',
      targetDate: input.targetDate ?? null,
      status: 'active',
      progress: 0,
      createdAt: now,
      updatedAt: now,
    });

    return this.getGoalDetailOrThrow(created.id);
  }

  updateGoal(input: IpcRequest<typeof IPC_CHANNELS.GOALS_UPDATE>): GoalDetail {
    const existing = this.goalsRepository.findGoalById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Goal not found.');
    }

    if (input.lifeAreaId !== undefined && input.lifeAreaId !== existing.lifeAreaId) {
      const area = this.lifeRepository.findAreaById(input.lifeAreaId);
      if (!area) {
        throw new AppError('VALIDATION_ERROR', 'Selected life area does not exist.');
      }
      if (area.status === 'archived') {
        throw new AppError('VALIDATION_ERROR', 'Cannot move a goal to an archived life area.');
      }
    }

    let nextProgress = input.progress;
    if (input.status === 'completed' && nextProgress === undefined) {
      nextProgress = 100;
    }

    this.goalsRepository.updateGoal(input.id, {
      ...(input.lifeAreaId !== undefined ? { lifeAreaId: input.lifeAreaId } : {}),
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.horizon !== undefined ? { horizon: input.horizon } : {}),
      ...(input.priority !== undefined ? { priority: input.priority } : {}),
      ...(input.targetDate !== undefined ? { targetDate: input.targetDate } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(nextProgress !== undefined ? { progress: Math.round(nextProgress) } : {}),
      updatedAt: new Date().toISOString(),
    });

    return this.getGoalDetailOrThrow(input.id);
  }

  createMilestone(input: IpcRequest<typeof IPC_CHANNELS.GOALS_CREATE_MILESTONE>): GoalDetail {
    const goal = this.goalsRepository.findGoalById(input.goalId);
    if (!goal) {
      throw new AppError('NOT_FOUND', 'Goal not found.');
    }
    const now = new Date().toISOString();
    this.goalsRepository.createMilestone({
      id: randomUUID(),
      goalId: input.goalId,
      title: input.title.trim(),
      dueDate: input.dueDate ?? null,
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    });
    this.syncProgressFromMilestones(input.goalId);
    return this.getGoalDetailOrThrow(input.goalId);
  }

  updateMilestone(input: IpcRequest<typeof IPC_CHANNELS.GOALS_UPDATE_MILESTONE>): GoalDetail {
    const existing = this.goalsRepository.findMilestoneById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Goal milestone not found.');
    }
    this.goalsRepository.updateMilestone(input.id, {
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.dueDate !== undefined ? { dueDate: input.dueDate } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      updatedAt: new Date().toISOString(),
    });
    this.syncProgressFromMilestones(existing.goalId);
    return this.getGoalDetailOrThrow(existing.goalId);
  }

  deleteMilestone(id: string): GoalDetail {
    const existing = this.goalsRepository.findMilestoneById(id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Goal milestone not found.');
    }
    this.goalsRepository.deleteMilestone(id);
    this.syncProgressFromMilestones(existing.goalId);
    return this.getGoalDetailOrThrow(existing.goalId);
  }
}
