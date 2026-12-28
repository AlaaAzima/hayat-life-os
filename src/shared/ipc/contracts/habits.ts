import { z } from 'zod';
import { IdSchema, IsoDateSchema } from './life';

export const HabitRecurrenceRuleSchema = z.enum(['daily', 'weekdays', 'weekends', 'custom']);
export type HabitRecurrenceRule = z.infer<typeof HabitRecurrenceRuleSchema>;

export const HabitStatusSchema = z.enum(['active', 'archived']);
export type HabitStatus = z.infer<typeof HabitStatusSchema>;

export const RoutineTypeSchema = z.enum(['morning', 'evening', 'custom']);
export type RoutineType = z.infer<typeof RoutineTypeSchema>;

export const HabitLogSchema = z.object({
  id: IdSchema,
  habitId: IdSchema,
  logDate: IsoDateSchema,
  completed: z.boolean(),
  value: z.number().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type HabitLog = z.infer<typeof HabitLogSchema>;

export const HabitDetailSchema = z.object({
  id: IdSchema,
  lifeAreaId: IdSchema.nullable(),
  lifeAreaName: z.string().nullable(),
  name: z.string(),
  description: z.string(),
  recurrenceRule: HabitRecurrenceRuleSchema,
  recurrenceDays: z.array(z.number().int().min(0).max(6)),
  targetValue: z.number().positive(),
  unit: z.string(),
  status: HabitStatusSchema,
  isScheduledToday: z.boolean(),
  todayCompleted: z.boolean(),
  todayValue: z.number().nonnegative(),
  currentStreak: z.number().int().nonnegative(),
  bestStreak: z.number().int().nonnegative(),
  completionRate: z.number().min(0).max(100),
  recentLogs: z.array(HabitLogSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type HabitDetail = z.infer<typeof HabitDetailSchema>;

export const RoutineDetailSchema = z.object({
  id: IdSchema,
  name: z.string(),
  routineType: RoutineTypeSchema,
  habitIds: z.array(IdSchema),
  habits: z.array(
    z.object({
      id: IdSchema,
      name: z.string(),
      todayCompleted: z.boolean(),
    }),
  ),
  completedCount: z.number().int().nonnegative(),
  totalCount: z.number().int().nonnegative(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type RoutineDetail = z.infer<typeof RoutineDetailSchema>;

export const HabitsListRequestSchema = z
  .object({
    date: IsoDateSchema.optional(),
    includeArchived: z.boolean().optional(),
  })
  .strict();

export const HabitsListResponseSchema = z.object({
  date: IsoDateSchema,
  habits: z.array(HabitDetailSchema),
  routines: z.array(RoutineDetailSchema),
});
export type HabitsOverview = z.infer<typeof HabitsListResponseSchema>;

export const HabitsCreateRequestSchema = z
  .object({
    lifeAreaId: IdSchema.nullable().optional(),
    name: z.string().trim().min(1).max(120),
    description: z.string().trim().max(500).optional(),
    recurrenceRule: HabitRecurrenceRuleSchema.optional(),
    recurrenceDays: z.array(z.number().int().min(0).max(6)).optional(),
    targetValue: z.number().positive().max(10000).optional(),
    unit: z.string().trim().min(1).max(30).optional(),
  })
  .strict();

export const HabitsUpdateRequestSchema = z
  .object({
    id: IdSchema,
    lifeAreaId: IdSchema.nullable().optional(),
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(500).optional(),
    recurrenceRule: HabitRecurrenceRuleSchema.optional(),
    recurrenceDays: z.array(z.number().int().min(0).max(6)).optional(),
    targetValue: z.number().positive().max(10000).optional(),
    unit: z.string().trim().min(1).max(30).optional(),
    status: HabitStatusSchema.optional(),
  })
  .strict();

export const HabitsLogRequestSchema = z
  .object({
    habitId: IdSchema,
    logDate: IsoDateSchema,
    completed: z.boolean(),
    value: z.number().nonnegative().max(10000).optional(),
  })
  .strict();

export const RoutinesCreateRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    routineType: RoutineTypeSchema,
    habitIds: z.array(IdSchema).optional(),
  })
  .strict();

export const RoutinesUpdateRequestSchema = z
  .object({
    id: IdSchema,
    name: z.string().trim().min(1).max(120).optional(),
    routineType: RoutineTypeSchema.optional(),
    habitIds: z.array(IdSchema).optional(),
  })
  .strict();

export const RoutinesDeleteRequestSchema = z.object({ id: IdSchema }).strict();
