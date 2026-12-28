import { randomUUID } from 'node:crypto';
import type { IpcRequest, LifeArea, LifeAreaSummary, LifeVision } from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { AppError } from '../db/errors';
import type { GoalsRepository } from '../repositories/goals.repository';
import type { LifeRepository } from '../repositories/life.repository';
import type { TasksRepository } from '../repositories/tasks.repository';

export class LifeService {
  constructor(
    private readonly lifeRepository: LifeRepository,
    private readonly goalsRepository: GoalsRepository,
    private readonly tasksRepository: TasksRepository,
  ) {}

  listAreas(includeArchived = false): { areas: LifeAreaSummary[] } {
    const areas = this.lifeRepository.listAreas(includeArchived);
    const allGoals = this.goalsRepository.listGoals({ includeArchived: true });
    const allTasks = this.tasksRepository.listTasks();

    const summaries: LifeAreaSummary[] = areas.map((area) => {
      const areaGoals = allGoals.filter((g) => g.lifeAreaId === area.id && g.status !== 'archived');
      const activeGoals = areaGoals.filter((g) => g.status === 'active');
      const completedGoals = areaGoals.filter((g) => g.status === 'completed');
      const averageGoalProgress =
        areaGoals.length > 0
          ? Math.round(areaGoals.reduce((sum, g) => sum + g.progress, 0) / areaGoals.length)
          : 0;
      const openTaskCount = allTasks.filter(
        (t) => t.lifeAreaId === area.id && t.status !== 'completed' && t.status !== 'cancelled',
      ).length;

      return {
        ...area,
        goalCount: areaGoals.length,
        activeGoalCount: activeGoals.length,
        completedGoalCount: completedGoals.length,
        averageGoalProgress,
        openTaskCount,
      };
    });

    return { areas: summaries };
  }

  createArea(input: IpcRequest<typeof IPC_CHANNELS.LIFE_CREATE_AREA>): LifeArea {
    const existing = this.lifeRepository
      .listAreas(true)
      .find((area) => area.name.toLowerCase() === input.name.trim().toLowerCase());
    if (existing) {
      throw new AppError('VALIDATION_ERROR', `Life area '${input.name.trim()}' already exists.`);
    }

    const now = new Date().toISOString();
    return this.lifeRepository.createArea({
      id: randomUUID(),
      name: input.name.trim(),
      description: input.description?.trim() ?? '',
      icon: input.icon ?? null,
      importanceWeight: input.importanceWeight ?? 1.0,
      status: 'active',
      createdAt: now,
      updatedAt: now,
    });
  }

  updateArea(input: IpcRequest<typeof IPC_CHANNELS.LIFE_UPDATE_AREA>): LifeArea {
    const existing = this.lifeRepository.findAreaById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Life area not found.');
    }

    if (input.name !== undefined) {
      const normalized = input.name.trim().toLowerCase();
      const conflict = this.lifeRepository
        .listAreas(true)
        .find((area) => area.id !== input.id && area.name.toLowerCase() === normalized);
      if (conflict) {
        throw new AppError('VALIDATION_ERROR', `Life area '${input.name.trim()}' already exists.`);
      }
    }

    const updated = this.lifeRepository.updateArea(input.id, {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.description !== undefined ? { description: input.description.trim() } : {}),
      ...(input.icon !== undefined ? { icon: input.icon } : {}),
      ...(input.importanceWeight !== undefined ? { importanceWeight: input.importanceWeight } : {}),
      ...(input.status !== undefined ? { status: input.status } : {}),
      updatedAt: new Date().toISOString(),
    });
    if (!updated) {
      throw new AppError('NOT_FOUND', 'Life area not found.');
    }
    return updated;
  }

  listVisions(): { visions: LifeVision[] } {
    return { visions: this.lifeRepository.listVisions() };
  }

  createVision(input: IpcRequest<typeof IPC_CHANNELS.LIFE_CREATE_VISION>): LifeVision {
    const now = new Date().toISOString();
    return this.lifeRepository.createVision({
      id: randomUUID(),
      title: input.title.trim(),
      content: input.content.trim(),
      createdAt: now,
      updatedAt: now,
    });
  }

  updateVision(input: IpcRequest<typeof IPC_CHANNELS.LIFE_UPDATE_VISION>): LifeVision {
    const existing = this.lifeRepository.findVisionById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Life vision not found.');
    }
    const updated = this.lifeRepository.updateVision(input.id, {
      ...(input.title !== undefined ? { title: input.title.trim() } : {}),
      ...(input.content !== undefined ? { content: input.content.trim() } : {}),
      updatedAt: new Date().toISOString(),
    });
    if (!updated) {
      throw new AppError('NOT_FOUND', 'Life vision not found.');
    }
    return updated;
  }

  deleteVision(id: string): { deleted: true } {
    const deleted = this.lifeRepository.deleteVision(id);
    if (!deleted) {
      throw new AppError('NOT_FOUND', 'Life vision not found.');
    }
    return { deleted: true };
  }
}
