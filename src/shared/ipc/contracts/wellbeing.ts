import { z } from 'zod';
import { DeletedResponseSchema, IdSchema, IsoDateSchema } from './life';

export const AppClassificationSchema = z.enum(['productive', 'neutral', 'distracting']);
export type AppClassification = z.infer<typeof AppClassificationSchema>;

export const ScreenTimeSourceSchema = z.enum(['manual', 'imported', 'integration']);
export type ScreenTimeSource = z.infer<typeof ScreenTimeSourceSchema>;

export const ScreenTimeMeasurementKindSchema = z.enum(['recorded', 'estimated']);
export type ScreenTimeMeasurementKind = z.infer<typeof ScreenTimeMeasurementKindSchema>;

export const PhoneFreeSessionStatusSchema = z.enum(['active', 'completed', 'cancelled']);
export type PhoneFreeSessionStatus = z.infer<typeof PhoneFreeSessionStatusSchema>;

export const ReductionPlanStatusSchema = z.enum(['active', 'completed', 'archived']);
export type ReductionPlanStatus = z.infer<typeof ReductionPlanStatusSchema>;

export const AppCategorySchema = z.object({
  id: IdSchema,
  name: z.string(),
  classification: AppClassificationSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type AppCategory = z.infer<typeof AppCategorySchema>;

export const ScreenTimeLogViewSchema = z.object({
  id: IdSchema,
  applicationName: z.string(),
  categoryId: IdSchema.nullable(),
  categoryName: z.string().nullable(),
  classification: AppClassificationSchema.nullable(),
  durationMinutes: z.number().int().positive(),
  source: ScreenTimeSourceSchema,
  measurementKind: ScreenTimeMeasurementKindSchema,
  logDate: IsoDateSchema,
  recordedAt: z.string(),
  notes: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ScreenTimeLogView = z.infer<typeof ScreenTimeLogViewSchema>;

export const DistractionLogViewSchema = z.object({
  id: IdSchema,
  trigger: z.string(),
  description: z.string(),
  applicationName: z.string(),
  durationMinutes: z.number().int().nonnegative(),
  logDate: IsoDateSchema,
  occurredAt: z.string(),
  createdAt: z.string(),
});
export type DistractionLogView = z.infer<typeof DistractionLogViewSchema>;

export const PhoneFreeSessionViewSchema = z.object({
  id: IdSchema,
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  plannedMinutes: z.number().int().positive(),
  actualMinutes: z.number().int().nonnegative(),
  status: PhoneFreeSessionStatusSchema,
  notes: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type PhoneFreeSessionView = z.infer<typeof PhoneFreeSessionViewSchema>;

export const UsageLimitViewSchema = z.object({
  id: IdSchema,
  categoryId: IdSchema.nullable(),
  categoryName: z.string().nullable(),
  dailyLimitMinutes: z.number().int().positive(),
  todayMinutes: z.number().int().nonnegative(),
  isExceeded: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type UsageLimitView = z.infer<typeof UsageLimitViewSchema>;

export const ReductionPlanViewSchema = z.object({
  id: IdSchema,
  title: z.string(),
  categoryId: IdSchema.nullable(),
  categoryName: z.string().nullable(),
  baselineMinutes: z.number().int().positive(),
  targetMinutes: z.number().int().nonnegative(),
  currentDailyAverageMinutes: z.number().nonnegative(),
  startDate: IsoDateSchema,
  endDate: IsoDateSchema,
  status: ReductionPlanStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ReductionPlanView = z.infer<typeof ReductionPlanViewSchema>;

export const WellbeingDailyPointSchema = z.object({
  date: IsoDateSchema,
  totalMinutes: z.number().int().nonnegative(),
  manualMinutes: z.number().int().nonnegative(),
  importedMinutes: z.number().int().nonnegative(),
  integrationMinutes: z.number().int().nonnegative(),
  recordedMinutes: z.number().int().nonnegative(),
  estimatedMinutes: z.number().int().nonnegative(),
  distractionMinutes: z.number().int().nonnegative(),
  phoneFreeMinutes: z.number().int().nonnegative(),
});
export type WellbeingDailyPoint = z.infer<typeof WellbeingDailyPointSchema>;

export const WellbeingOverviewRequestSchema = z
  .object({
    startDate: IsoDateSchema.optional(),
    endDate: IsoDateSchema.optional(),
  })
  .strict();

export const WellbeingOverviewResponseSchema = z.object({
  startDate: IsoDateSchema,
  endDate: IsoDateSchema,
  categories: z.array(AppCategorySchema),
  screenTimeLogs: z.array(ScreenTimeLogViewSchema),
  distractions: z.array(DistractionLogViewSchema),
  activePhoneFreeSession: PhoneFreeSessionViewSchema.nullable(),
  phoneFreeSessions: z.array(PhoneFreeSessionViewSchema),
  usageLimits: z.array(UsageLimitViewSchema),
  reductionPlans: z.array(ReductionPlanViewSchema),
  dailySeries: z.array(WellbeingDailyPointSchema),
  summary: z.object({
    totalMinutes: z.number().int().nonnegative(),
    manualMinutes: z.number().int().nonnegative(),
    importedMinutes: z.number().int().nonnegative(),
    integrationMinutes: z.number().int().nonnegative(),
    recordedMinutes: z.number().int().nonnegative(),
    estimatedMinutes: z.number().int().nonnegative(),
    productiveMinutes: z.number().int().nonnegative(),
    distractingMinutes: z.number().int().nonnegative(),
    totalDistractionEvents: z.number().int().nonnegative(),
    totalPhoneFreeMinutes: z.number().int().nonnegative(),
    activeDaysCount: z.number().int().nonnegative(),
    isPatternDataSufficient: z.boolean(),
    patternInsights: z.array(z.string()),
  }),
});
export type WellbeingOverview = z.infer<typeof WellbeingOverviewResponseSchema>;

export const WellbeingCreateCategoryRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    classification: AppClassificationSchema.optional(),
  })
  .strict();

export const WellbeingUpdateCategoryRequestSchema = z
  .object({
    id: IdSchema,
    name: z.string().trim().min(1).max(80).optional(),
    classification: AppClassificationSchema.optional(),
  })
  .strict();

export const WellbeingLogScreenTimeRequestSchema = z
  .object({
    applicationName: z.string().trim().min(1).max(120),
    categoryId: IdSchema.nullable().optional(),
    durationMinutes: z.number().int().positive().max(1440),
    source: ScreenTimeSourceSchema.optional(),
    measurementKind: ScreenTimeMeasurementKindSchema.optional(),
    logDate: IsoDateSchema.optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .strict();

export const WellbeingImportScreenTimeRequestSchema = z
  .object({
    format: z.enum(['csv', 'json']),
    rawContent: z.string().trim().min(1).max(100000),
    defaultMeasurementKind: ScreenTimeMeasurementKindSchema.optional(),
  })
  .strict();

export const WellbeingImportScreenTimeResponseSchema = z.object({
  importedCount: z.number().int().nonnegative(),
  skippedCount: z.number().int().nonnegative(),
  logs: z.array(ScreenTimeLogViewSchema),
});
export type WellbeingImportResult = z.infer<typeof WellbeingImportScreenTimeResponseSchema>;

export const WellbeingDeleteIdRequestSchema = z
  .object({
    id: IdSchema,
  })
  .strict();

export const WellbeingLogDistractionRequestSchema = z
  .object({
    trigger: z.string().trim().min(1).max(160),
    description: z.string().trim().max(500).optional(),
    applicationName: z.string().trim().max(120).optional(),
    durationMinutes: z.number().int().nonnegative().max(1440).optional(),
    logDate: IsoDateSchema.optional(),
  })
  .strict();

export const WellbeingStartPhoneFreeRequestSchema = z
  .object({
    plannedMinutes: z.number().int().positive().max(720).optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .strict();

export const WellbeingStopPhoneFreeRequestSchema = z
  .object({
    sessionId: IdSchema,
    status: z.enum(['completed', 'cancelled']),
    notes: z.string().trim().max(500).optional(),
  })
  .strict();

export const WellbeingSetUsageLimitRequestSchema = z
  .object({
    categoryId: IdSchema.nullable().optional(),
    dailyLimitMinutes: z.number().int().positive().max(1440),
  })
  .strict();

export const WellbeingCreateReductionPlanRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(140),
    categoryId: IdSchema.nullable().optional(),
    baselineMinutes: z.number().int().positive().max(1440),
    targetMinutes: z.number().int().nonnegative().max(1440),
    startDate: IsoDateSchema.optional(),
    endDate: IsoDateSchema,
  })
  .strict();

export const WellbeingUpdateReductionPlanRequestSchema = z
  .object({
    id: IdSchema,
    status: ReductionPlanStatusSchema.optional(),
    targetMinutes: z.number().int().nonnegative().max(1440).optional(),
  })
  .strict();

export { DeletedResponseSchema as WellbeingDeletedResponseSchema };
