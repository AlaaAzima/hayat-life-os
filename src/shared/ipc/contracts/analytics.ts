import { z } from 'zod';
import { IdSchema, IsoDateSchema } from './life';

export const AnalyticsReportRequestSchema = z
  .object({
    startDate: IsoDateSchema,
    endDate: IsoDateSchema,
    lifeAreaId: IdSchema.optional(),
  })
  .strict();

export const AnalyticsDataQualitySchema = z.object({
  isSufficient: z.boolean(),
  activeDaysCount: z.number().int().nonnegative(),
  totalRecordsCount: z.number().int().nonnegative(),
  warnings: z.array(z.string()),
});

export const AnalyticsDailyPointSchema = z.object({
  date: IsoDateSchema,
  plannedMinutes: z.number().int().nonnegative(),
  actualFocusMinutes: z.number().int().nonnegative(),
  completedTasks: z.number().int().nonnegative(),
  scheduledHabits: z.number().int().nonnegative(),
  completedHabits: z.number().int().nonnegative(),
  screenTimeMinutes: z.number().int().nonnegative().default(0),
});
export type AnalyticsDailyPoint = z.infer<typeof AnalyticsDailyPointSchema>;

export const AnalyticsLifeAreaRowSchema = z.object({
  lifeAreaId: IdSchema,
  name: z.string(),
  importanceWeight: z.number(),
  goalCount: z.number().int().nonnegative(),
  averageGoalProgress: z.number().min(0).max(100),
  openTasks: z.number().int().nonnegative(),
  completedTasks: z.number().int().nonnegative(),
  focusMinutes: z.number().int().nonnegative(),
  plannedMinutes: z.number().int().nonnegative(),
  attentionSharePercent: z.number().min(0).max(100),
});
export type AnalyticsLifeAreaRow = z.infer<typeof AnalyticsLifeAreaRowSchema>;

export const AnalyticsGoalItemSchema = z.object({
  id: IdSchema,
  title: z.string(),
  lifeAreaName: z.string(),
  horizon: z.string(),
  status: z.string(),
  progress: z.number().min(0).max(100),
  isDelayed: z.boolean(),
});

export const AnalyticsProjectItemSchema = z.object({
  id: IdSchema,
  title: z.string(),
  status: z.string(),
  progress: z.number().min(0).max(100),
  totalTasks: z.number().int().nonnegative(),
  completedTasks: z.number().int().nonnegative(),
  isDelayed: z.boolean(),
});

export const AnalyticsHabitConsistencyRowSchema = z.object({
  id: IdSchema,
  name: z.string(),
  recurrenceRule: z.string(),
  scheduledCount: z.number().int().nonnegative(),
  completedCount: z.number().int().nonnegative(),
  completionRate: z.number().min(0).max(100),
  currentStreak: z.number().int().nonnegative(),
  bestStreak: z.number().int().nonnegative(),
});

export const AnalyticsReportResponseSchema = z.object({
  startDate: IsoDateSchema,
  endDate: IsoDateSchema,
  lifeAreaId: IdSchema.nullable(),
  dataQuality: AnalyticsDataQualitySchema,
  summary: z.object({
    totalPlannedMinutes: z.number().int().nonnegative(),
    totalActualFocusMinutes: z.number().int().nonnegative(),
    totalTaskActualMinutes: z.number().int().nonnegative(),
    planAdherenceRate: z.number().min(0).max(200),
    tasksCreatedCount: z.number().int().nonnegative(),
    tasksCompletedCount: z.number().int().nonnegative(),
    overdueTasksCount: z.number().int().nonnegative(),
    averageGoalProgress: z.number().min(0).max(100),
    delayedGoalsCount: z.number().int().nonnegative(),
    averageProjectProgress: z.number().min(0).max(100),
    delayedProjectsCount: z.number().int().nonnegative(),
    habitCompletionRate: z.number().min(0).max(100),
    totalFocusSessions: z.number().int().nonnegative(),
    totalInterruptions: z.number().int().nonnegative(),
  }),
  dailySeries: z.array(AnalyticsDailyPointSchema),
  lifeAreaBreakdown: z.array(AnalyticsLifeAreaRowSchema),
  goalProgress: z.array(AnalyticsGoalItemSchema),
  projectProgress: z.array(AnalyticsProjectItemSchema),
  habitConsistency: z.array(AnalyticsHabitConsistencyRowSchema),
  overdueStats: z.object({
    totalOverdue: z.number().int().nonnegative(),
    byPriority: z.object({
      urgent: z.number().int().nonnegative(),
      high: z.number().int().nonnegative(),
      medium: z.number().int().nonnegative(),
      low: z.number().int().nonnegative(),
    }),
    topOverdue: z.array(
      z.object({
        id: IdSchema,
        title: z.string(),
        dueDate: z.string(),
        priority: z.string(),
        lifeAreaName: z.string().nullable(),
      }),
    ),
  }),
  monthlyReport: z.object({
    monthLabel: z.string(),
    completedTasks: z.number().int().nonnegative(),
    completedMilestones: z.number().int().nonnegative(),
    focusHours: z.number().nonnegative(),
    habitCheckIns: z.number().int().nonnegative(),
    topLifeAreaName: z.string().nullable(),
    attentionNeededAreaName: z.string().nullable(),
  }),
  screenTimeSummary: z.object({
    totalMinutes: z.number().int().nonnegative(),
    recordedMinutes: z.number().int().nonnegative(),
    estimatedMinutes: z.number().int().nonnegative(),
    manualMinutes: z.number().int().nonnegative(),
    importedMinutes: z.number().int().nonnegative(),
    phoneFreeMinutes: z.number().int().nonnegative(),
    distractionCount: z.number().int().nonnegative(),
  }),
});
export type AnalyticsReport = z.infer<typeof AnalyticsReportResponseSchema>;
