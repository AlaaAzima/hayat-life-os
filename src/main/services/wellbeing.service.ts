import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type {
  AppCategory,
  DistractionLogView,
  IpcRequest,
  PhoneFreeSessionView,
  ReductionPlanView,
  ScreenTimeLogView,
  ScreenTimeMeasurementKind,
  UsageLimitView,
  WellbeingDailyPoint,
  WellbeingImportResult,
  WellbeingOverview,
} from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { AppError } from '../db/errors';
import type {
  AppCategoryRow,
  DistractionLogRow,
  PhoneFreeSessionRow,
  ReductionPlanRow,
  ScreenTimeLogRow,
  WellbeingRepository,
} from '../repositories/wellbeing.repository';
import { addDaysToIsoDate, formatLocalIsoDate } from './date-utils';

const ImportRowSchema = z.object({
  applicationName: z.string().trim().min(1).max(120),
  durationMinutes: z.number().int().positive().max(1440),
  logDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  category: z.string().trim().min(1).max(80).optional(),
  measurementKind: z.enum(['recorded', 'estimated']).optional(),
  notes: z.string().trim().max(500).optional(),
});

function enumerateDates(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  let current = startDate;
  while (current <= endDate && dates.length < 366) {
    dates.push(current);
    current = addDaysToIsoDate(current, 1);
  }
  return dates;
}

function splitCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  values.push(current.trim());
  return values;
}

export class WellbeingService {
  constructor(
    private readonly repository: WellbeingRepository,
    private readonly getToday: () => string = () => formatLocalIsoDate(),
    private readonly getNow: () => Date = () => new Date(),
  ) {}

  getOverview(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_GET_OVERVIEW> = {},
  ): WellbeingOverview {
    const today = this.getToday();
    const endDate = input.endDate ?? today;
    const startDate = input.startDate ?? addDaysToIsoDate(endDate, -6);

    if (endDate < startDate) {
      throw new AppError('VALIDATION_ERROR', 'End date must be on or after start date.');
    }

    const dates = enumerateDates(startDate, endDate);
    if (dates.length > 365) {
      throw new AppError('VALIDATION_ERROR', 'Wellbeing range cannot exceed 365 days.');
    }

    const categories = this.repository.listCategories();
    const categoryMap = new Map<string, AppCategoryRow>(categories.map((c) => [c.id, c]));

    const allLogs = this.repository.listScreenTimeLogs();
    const rangeLogs = allLogs.filter((l) => l.logDate >= startDate && l.logDate <= endDate);
    const todayLogs = allLogs.filter((l) => l.logDate === today);

    const allDistractions = this.repository.listDistractions();
    const rangeDistractions = allDistractions.filter(
      (d) => d.logDate >= startDate && d.logDate <= endDate,
    );

    const activePhoneFree = this.repository.findActivePhoneFreeSession() ?? null;
    const phoneFreeSessions = this.repository.listPhoneFreeSessions();

    const limits = this.repository.listUsageLimits();
    const plans = this.repository.listReductionPlans();

    const dailyMap = new Map<string, WellbeingDailyPoint>();
    for (const date of dates) {
      dailyMap.set(date, {
        date,
        totalMinutes: 0,
        manualMinutes: 0,
        importedMinutes: 0,
        integrationMinutes: 0,
        recordedMinutes: 0,
        estimatedMinutes: 0,
        distractionMinutes: 0,
        phoneFreeMinutes: 0,
      });
    }

    let totalMinutes = 0;
    let manualMinutes = 0;
    let importedMinutes = 0;
    let integrationMinutes = 0;
    let recordedMinutes = 0;
    let estimatedMinutes = 0;
    let productiveMinutes = 0;
    let distractingMinutes = 0;

    for (const log of rangeLogs) {
      totalMinutes += log.durationMinutes;
      if (log.source === 'manual') manualMinutes += log.durationMinutes;
      else if (log.source === 'imported') importedMinutes += log.durationMinutes;
      else integrationMinutes += log.durationMinutes;

      if (log.measurementKind === 'recorded') recordedMinutes += log.durationMinutes;
      else estimatedMinutes += log.durationMinutes;

      const category = log.categoryId ? categoryMap.get(log.categoryId) : undefined;
      if (category?.classification === 'productive') productiveMinutes += log.durationMinutes;
      if (category?.classification === 'distracting') distractingMinutes += log.durationMinutes;

      const point = dailyMap.get(log.logDate);
      if (point) {
        point.totalMinutes += log.durationMinutes;
        if (log.source === 'manual') point.manualMinutes += log.durationMinutes;
        else if (log.source === 'imported') point.importedMinutes += log.durationMinutes;
        else point.integrationMinutes += log.durationMinutes;

        if (log.measurementKind === 'recorded') point.recordedMinutes += log.durationMinutes;
        else point.estimatedMinutes += log.durationMinutes;
      }
    }

    for (const d of rangeDistractions) {
      const point = dailyMap.get(d.logDate);
      if (point) {
        point.distractionMinutes += d.durationMinutes;
      }
    }

    let totalPhoneFreeMinutes = 0;
    for (const session of phoneFreeSessions) {
      if (session.status !== 'completed') continue;
      const sessionDate = formatLocalIsoDate(new Date(session.startedAt));
      if (sessionDate >= startDate && sessionDate <= endDate) {
        totalPhoneFreeMinutes += session.actualMinutes;
        const point = dailyMap.get(sessionDate);
        if (point) {
          point.phoneFreeMinutes += session.actualMinutes;
        }
      }
    }

    const dailySeries = dates.map((d) => dailyMap.get(d)!);
    const activeDaysCount = dailySeries.filter((d) => d.totalMinutes > 0).length;
    const isPatternDataSufficient = activeDaysCount >= 3 && rangeLogs.length >= 3;

    const patternInsights: string[] = [];
    if (!isPatternDataSufficient) {
      patternInsights.push(
        `Insufficient screen time history (${activeDaysCount} active day(s), ${rangeLogs.length} record(s)). Record at least 3 days of usage to identify reliable patterns.`,
      );
    } else {
      const avgDaily = Math.round(totalMinutes / activeDaysCount);
      patternInsights.push(
        `Average logged usage is ${avgDaily} min/day across ${activeDaysCount} active days.`,
      );
      if (estimatedMinutes > 0 && recordedMinutes > 0) {
        patternInsights.push(
          `Recorded usage accounts for ${recordedMinutes} min, while ${estimatedMinutes} min is estimated.`,
        );
      }
      if (distractingMinutes > productiveMinutes && distractingMinutes > 0) {
        patternInsights.push(
          `Distracting-category apps (${distractingMinutes} min) exceed productive-category usage (${productiveMinutes} min).`,
        );
      }
    }

    const usageLimitsView: UsageLimitView[] = limits.map((limit) => {
      const cat = limit.categoryId ? categoryMap.get(limit.categoryId) : undefined;
      const todayMinutes = todayLogs
        .filter((l) => (limit.categoryId === null ? true : l.categoryId === limit.categoryId))
        .reduce((acc, l) => acc + l.durationMinutes, 0);
      return {
        id: limit.id,
        categoryId: limit.categoryId,
        categoryName: cat?.name ?? null,
        dailyLimitMinutes: limit.dailyLimitMinutes,
        todayMinutes,
        isExceeded: todayMinutes > limit.dailyLimitMinutes,
        createdAt: limit.createdAt,
        updatedAt: limit.updatedAt,
      };
    });

    const reductionPlansView: ReductionPlanView[] = plans.map((plan) => {
      const cat = plan.categoryId ? categoryMap.get(plan.categoryId) : undefined;
      const planLogs = allLogs.filter(
        (l) =>
          l.logDate >= plan.startDate &&
          l.logDate <= plan.endDate &&
          (plan.categoryId === null ? true : l.categoryId === plan.categoryId),
      );
      const dayCount = Math.max(1, new Set(planLogs.map((l) => l.logDate)).size);
      const sumMinutes = planLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
      return {
        id: plan.id,
        title: plan.title,
        categoryId: plan.categoryId,
        categoryName: cat?.name ?? null,
        baselineMinutes: plan.baselineMinutes,
        targetMinutes: plan.targetMinutes,
        currentDailyAverageMinutes:
          planLogs.length > 0 ? Number((sumMinutes / dayCount).toFixed(1)) : 0,
        startDate: plan.startDate,
        endDate: plan.endDate,
        status: plan.status,
        createdAt: plan.createdAt,
        updatedAt: plan.updatedAt,
      };
    });

    return {
      startDate,
      endDate,
      categories,
      screenTimeLogs: rangeLogs.map((l) => this.mapLogToView(l, categoryMap)),
      distractions: rangeDistractions,
      activePhoneFreeSession: activePhoneFree,
      phoneFreeSessions,
      usageLimits: usageLimitsView,
      reductionPlans: reductionPlansView,
      dailySeries,
      summary: {
        totalMinutes,
        manualMinutes,
        importedMinutes,
        integrationMinutes,
        recordedMinutes,
        estimatedMinutes,
        productiveMinutes,
        distractingMinutes,
        totalDistractionEvents: rangeDistractions.length,
        totalPhoneFreeMinutes,
        activeDaysCount,
        isPatternDataSufficient,
        patternInsights,
      },
    };
  }

  createCategory(input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_CREATE_CATEGORY>): AppCategory {
    const existing = this.repository.findCategoryByName(input.name);
    if (existing) {
      throw new AppError('DB_CONSTRAINT', `App category "${input.name}" already exists.`);
    }
    const nowIso = this.getNow().toISOString();
    return this.repository.createCategory({
      id: randomUUID(),
      name: input.name,
      classification: input.classification ?? 'neutral',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  updateCategory(input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_UPDATE_CATEGORY>): AppCategory {
    const existing = this.repository.findCategoryById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'App category does not exist.');
    }
    if (input.name && input.name !== existing.name) {
      const duplicate = this.repository.findCategoryByName(input.name);
      if (duplicate) {
        throw new AppError('DB_CONSTRAINT', `App category "${input.name}" already exists.`);
      }
    }
    const updated = this.repository.updateCategory(input.id, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.classification !== undefined ? { classification: input.classification } : {}),
      updatedAt: this.getNow().toISOString(),
    });
    if (!updated) {
      throw new AppError('NOT_FOUND', 'App category does not exist.');
    }
    return updated;
  }

  logScreenTime(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_LOG_SCREEN_TIME>,
  ): ScreenTimeLogView {
    if (input.categoryId) {
      const cat = this.repository.findCategoryById(input.categoryId);
      if (!cat) {
        throw new AppError('NOT_FOUND', 'Selected app category does not exist.');
      }
    }
    const nowIso = this.getNow().toISOString();
    const row = this.repository.createScreenTimeLog({
      id: randomUUID(),
      applicationName: input.applicationName,
      categoryId: input.categoryId ?? null,
      durationMinutes: input.durationMinutes,
      source: input.source ?? 'manual',
      measurementKind: input.measurementKind ?? 'recorded',
      logDate: input.logDate ?? this.getToday(),
      recordedAt: nowIso,
      notes: input.notes ?? '',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    const categories = new Map(this.repository.listCategories().map((c) => [c.id, c]));
    return this.mapLogToView(row, categories);
  }

  importScreenTime(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_IMPORT_SCREEN_TIME>,
  ): WellbeingImportResult {
    const defaultKind: ScreenTimeMeasurementKind = input.defaultMeasurementKind ?? 'recorded';
    const parsedRows: Array<z.infer<typeof ImportRowSchema>> = [];
    let skippedCount = 0;

    if (input.format === 'json') {
      let jsonData: unknown;
      try {
        jsonData = JSON.parse(input.rawContent);
      } catch {
        throw new AppError('VALIDATION_ERROR', 'Imported JSON payload is not valid JSON.');
      }
      if (!Array.isArray(jsonData)) {
        throw new AppError('VALIDATION_ERROR', 'Imported JSON must be an array of records.');
      }
      for (const item of jsonData) {
        if (!item || typeof item !== 'object') {
          skippedCount += 1;
          continue;
        }
        const rec = item as Record<string, unknown>;
        const candidate = {
          applicationName: String(rec.applicationName ?? rec.app ?? rec.application ?? '').trim(),
          durationMinutes: Number(rec.durationMinutes ?? rec.minutes ?? rec.duration),
          logDate: String(rec.logDate ?? rec.date ?? this.getToday()).trim(),
          category:
            typeof rec.category === 'string' && rec.category.trim().length > 0
              ? rec.category.trim()
              : undefined,
          measurementKind:
            rec.measurementKind === 'estimated' || rec.measurementKind === 'recorded'
              ? rec.measurementKind
              : defaultKind,
          notes: typeof rec.notes === 'string' ? rec.notes.trim() : undefined,
        };
        const checked = ImportRowSchema.safeParse(candidate);
        if (checked.success) {
          parsedRows.push(checked.data);
        } else {
          skippedCount += 1;
        }
      }
    } else {
      const lines = input.rawContent
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l.length > 0);
      if (lines.length === 0) {
        throw new AppError('VALIDATION_ERROR', 'CSV content cannot be empty.');
      }
      const firstCols = splitCsvLine(lines[0] ?? '').map((c) => c.toLowerCase());
      const hasHeader =
        firstCols.includes('application') ||
        firstCols.includes('applicationname') ||
        firstCols.includes('app') ||
        firstCols.includes('minutes') ||
        firstCols.includes('duration');

      const dataLines = hasHeader ? lines.slice(1) : lines;
      const appIdx = hasHeader
        ? firstCols.findIndex((c) => c === 'application' || c === 'applicationname' || c === 'app')
        : 0;
      const minIdx = hasHeader
        ? firstCols.findIndex((c) => c === 'minutes' || c === 'durationminutes' || c === 'duration')
        : 1;
      const dateIdx = hasHeader ? firstCols.findIndex((c) => c === 'date' || c === 'logdate') : 2;
      const catIdx = hasHeader ? firstCols.findIndex((c) => c === 'category') : 3;
      const kindIdx = hasHeader
        ? firstCols.findIndex((c) => c === 'measurementkind' || c === 'kind')
        : 4;
      const notesIdx = hasHeader ? firstCols.findIndex((c) => c === 'notes') : 5;

      for (const line of dataLines) {
        const cols = splitCsvLine(line);
        const appName = (appIdx >= 0 ? cols[appIdx] : undefined) ?? '';
        const minutesRaw = Number(minIdx >= 0 ? cols[minIdx] : undefined);
        const logDateRaw =
          ((dateIdx >= 0 ? cols[dateIdx] : undefined) ?? '').trim() || this.getToday();
        const catRaw = catIdx >= 0 ? cols[catIdx]?.trim() : undefined;
        const kindRaw = kindIdx >= 0 ? cols[kindIdx]?.trim() : undefined;
        const notesRaw = notesIdx >= 0 ? cols[notesIdx]?.trim() : undefined;

        const checked = ImportRowSchema.safeParse({
          applicationName: appName,
          durationMinutes: minutesRaw,
          logDate: logDateRaw,
          ...(catRaw ? { category: catRaw } : {}),
          measurementKind:
            kindRaw === 'estimated' || kindRaw === 'recorded' ? kindRaw : defaultKind,
          ...(notesRaw ? { notes: notesRaw } : {}),
        });
        if (checked.success) {
          parsedRows.push(checked.data);
        } else {
          skippedCount += 1;
        }
      }
    }

    if (parsedRows.length === 0) {
      throw new AppError(
        'VALIDATION_ERROR',
        'No valid screen time records were found in the imported data.',
      );
    }

    const nowIso = this.getNow().toISOString();
    const existingCats = new Map(this.repository.listCategories().map((c) => [c.name, c]));
    const rowsToInsert: ScreenTimeLogRow[] = [];

    for (const item of parsedRows) {
      let categoryId: string | null = null;
      if (item.category) {
        let cat = existingCats.get(item.category);
        if (!cat) {
          cat = this.repository.createCategory({
            id: randomUUID(),
            name: item.category,
            classification: 'neutral',
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          existingCats.set(cat.name, cat);
        }
        categoryId = cat.id;
      }

      rowsToInsert.push({
        id: randomUUID(),
        applicationName: item.applicationName,
        categoryId,
        durationMinutes: item.durationMinutes,
        source: 'imported',
        measurementKind: item.measurementKind ?? defaultKind,
        logDate: item.logDate,
        recordedAt: nowIso,
        notes: item.notes ?? '',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    const inserted = this.repository.createScreenTimeLogsBatch(rowsToInsert);
    const catById = new Map(this.repository.listCategories().map((c) => [c.id, c]));

    return {
      importedCount: inserted.length,
      skippedCount,
      logs: inserted.map((l) => this.mapLogToView(l, catById)),
    };
  }

  deleteScreenTime(id: string): { id: string; deleted: true } {
    if (!this.repository.deleteScreenTimeLog(id)) {
      throw new AppError('NOT_FOUND', 'Screen time log does not exist.');
    }
    return { id, deleted: true };
  }

  logDistraction(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_LOG_DISTRACTION>,
  ): DistractionLogView {
    const nowIso = this.getNow().toISOString();
    const row: DistractionLogRow = {
      id: randomUUID(),
      trigger: input.trigger,
      description: input.description ?? '',
      applicationName: input.applicationName ?? '',
      durationMinutes: input.durationMinutes ?? 0,
      logDate: input.logDate ?? this.getToday(),
      occurredAt: nowIso,
      createdAt: nowIso,
    };
    return this.repository.createDistraction(row);
  }

  deleteDistraction(id: string): { id: string; deleted: true } {
    if (!this.repository.deleteDistraction(id)) {
      throw new AppError('NOT_FOUND', 'Distraction log does not exist.');
    }
    return { id, deleted: true };
  }

  startPhoneFreeSession(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_START_PHONE_FREE> = {},
  ): PhoneFreeSessionView {
    const existing = this.repository.findActivePhoneFreeSession();
    if (existing) {
      throw new AppError('VALIDATION_ERROR', 'A phone-free session is already active.');
    }
    const nowIso = this.getNow().toISOString();
    const row: PhoneFreeSessionRow = {
      id: randomUUID(),
      startedAt: nowIso,
      endedAt: null,
      plannedMinutes: input.plannedMinutes ?? 60,
      actualMinutes: 0,
      status: 'active',
      notes: input.notes ?? '',
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    return this.repository.createPhoneFreeSession(row);
  }

  stopPhoneFreeSession(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_STOP_PHONE_FREE>,
  ): PhoneFreeSessionView {
    const existing = this.repository.findPhoneFreeSessionById(input.sessionId);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Phone-free session does not exist.');
    }
    if (existing.status !== 'active') {
      throw new AppError('VALIDATION_ERROR', 'Phone-free session is already closed.');
    }
    const now = this.getNow();
    const nowIso = now.toISOString();
    const elapsedMinutes = Math.max(
      1,
      Math.round((now.getTime() - new Date(existing.startedAt).getTime()) / 60000),
    );
    const updated = this.repository.updatePhoneFreeSession(existing.id, {
      endedAt: nowIso,
      actualMinutes: input.status === 'completed' ? elapsedMinutes : 0,
      status: input.status,
      ...(input.notes !== undefined ? { notes: input.notes } : {}),
      updatedAt: nowIso,
    });
    if (!updated) {
      throw new AppError('NOT_FOUND', 'Phone-free session does not exist.');
    }
    return updated;
  }

  setUsageLimit(input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_SET_USAGE_LIMIT>): UsageLimitView {
    if (input.categoryId) {
      const cat = this.repository.findCategoryById(input.categoryId);
      if (!cat) {
        throw new AppError('NOT_FOUND', 'Selected app category does not exist.');
      }
    }
    const nowIso = this.getNow().toISOString();
    const saved = this.repository.upsertUsageLimit({
      id: randomUUID(),
      categoryId: input.categoryId ?? null,
      dailyLimitMinutes: input.dailyLimitMinutes,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    const today = this.getToday();
    const cat = saved.categoryId ? this.repository.findCategoryById(saved.categoryId) : undefined;
    const todayMinutes = this.repository
      .listScreenTimeLogs()
      .filter(
        (l) =>
          l.logDate === today &&
          (saved.categoryId === null ? true : l.categoryId === saved.categoryId),
      )
      .reduce((acc, l) => acc + l.durationMinutes, 0);

    return {
      id: saved.id,
      categoryId: saved.categoryId,
      categoryName: cat?.name ?? null,
      dailyLimitMinutes: saved.dailyLimitMinutes,
      todayMinutes,
      isExceeded: todayMinutes > saved.dailyLimitMinutes,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    };
  }

  deleteUsageLimit(id: string): { id: string; deleted: true } {
    if (!this.repository.deleteUsageLimit(id)) {
      throw new AppError('NOT_FOUND', 'Usage target does not exist.');
    }
    return { id, deleted: true };
  }

  createReductionPlan(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_CREATE_REDUCTION_PLAN>,
  ): ReductionPlanView {
    const startDate = input.startDate ?? this.getToday();
    if (input.endDate < startDate) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Reduction plan end date must be on or after start date.',
      );
    }
    if (input.targetMinutes > input.baselineMinutes) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Target daily minutes must be less than or equal to baseline minutes.',
      );
    }
    if (input.categoryId) {
      const cat = this.repository.findCategoryById(input.categoryId);
      if (!cat) {
        throw new AppError('NOT_FOUND', 'Selected app category does not exist.');
      }
    }
    const nowIso = this.getNow().toISOString();
    const saved = this.repository.createReductionPlan({
      id: randomUUID(),
      title: input.title,
      categoryId: input.categoryId ?? null,
      baselineMinutes: input.baselineMinutes,
      targetMinutes: input.targetMinutes,
      startDate,
      endDate: input.endDate,
      status: 'active',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
    return this.mapReductionPlanToView(saved);
  }

  updateReductionPlan(
    input: IpcRequest<typeof IPC_CHANNELS.WELLBEING_UPDATE_REDUCTION_PLAN>,
  ): ReductionPlanView {
    const existing = this.repository.findReductionPlanById(input.id);
    if (!existing) {
      throw new AppError('NOT_FOUND', 'Reduction plan does not exist.');
    }
    if (input.targetMinutes !== undefined && input.targetMinutes > existing.baselineMinutes) {
      throw new AppError(
        'VALIDATION_ERROR',
        'Target daily minutes must be less than or equal to baseline minutes.',
      );
    }
    const updated = this.repository.updateReductionPlan(existing.id, {
      ...(input.status !== undefined ? { status: input.status } : {}),
      ...(input.targetMinutes !== undefined ? { targetMinutes: input.targetMinutes } : {}),
      updatedAt: this.getNow().toISOString(),
    });
    if (!updated) {
      throw new AppError('NOT_FOUND', 'Reduction plan does not exist.');
    }
    return this.mapReductionPlanToView(updated);
  }

  private mapLogToView(
    log: ScreenTimeLogRow,
    categoryMap: ReadonlyMap<string, AppCategoryRow>,
  ): ScreenTimeLogView {
    const cat = log.categoryId ? categoryMap.get(log.categoryId) : undefined;
    return {
      id: log.id,
      applicationName: log.applicationName,
      categoryId: log.categoryId,
      categoryName: cat?.name ?? null,
      classification: cat?.classification ?? null,
      durationMinutes: log.durationMinutes,
      source: log.source,
      measurementKind: log.measurementKind,
      logDate: log.logDate,
      recordedAt: log.recordedAt,
      notes: log.notes,
      createdAt: log.createdAt,
      updatedAt: log.updatedAt,
    };
  }

  private mapReductionPlanToView(plan: ReductionPlanRow): ReductionPlanView {
    const cat = plan.categoryId ? this.repository.findCategoryById(plan.categoryId) : undefined;
    const planLogs = this.repository
      .listScreenTimeLogs()
      .filter(
        (l) =>
          l.logDate >= plan.startDate &&
          l.logDate <= plan.endDate &&
          (plan.categoryId === null ? true : l.categoryId === plan.categoryId),
      );
    const dayCount = Math.max(1, new Set(planLogs.map((l) => l.logDate)).size);
    const sumMinutes = planLogs.reduce((acc, l) => acc + l.durationMinutes, 0);
    return {
      id: plan.id,
      title: plan.title,
      categoryId: plan.categoryId,
      categoryName: cat?.name ?? null,
      baselineMinutes: plan.baselineMinutes,
      targetMinutes: plan.targetMinutes,
      currentDailyAverageMinutes:
        planLogs.length > 0 ? Number((sumMinutes / dayCount).toFixed(1)) : 0,
      startDate: plan.startDate,
      endDate: plan.endDate,
      status: plan.status,
      createdAt: plan.createdAt,
      updatedAt: plan.updatedAt,
    };
  }
}
