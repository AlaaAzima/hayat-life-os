import { z } from 'zod';
import { IdSchema, IsoDateSchema } from './life';

export const TimeStringSchema = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Time must use HH:MM (24-hour).');

export const LocalDateTimeSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/, 'Timestamp must use YYYY-MM-DDTHH:MM.');

export const TimeBlockStatusSchema = z.enum(['planned', 'completed', 'missed', 'cancelled']);
export type TimeBlockStatus = z.infer<typeof TimeBlockStatusSchema>;

export const AvailabilityRuleSchema = z.object({
  id: IdSchema,
  weekday: z.number().int().min(0).max(6),
  startTime: TimeStringSchema,
  endTime: TimeStringSchema,
  available: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type AvailabilityRule = z.infer<typeof AvailabilityRuleSchema>;

export const CalendarEventSchema = z.object({
  id: IdSchema,
  title: z.string(),
  startAt: LocalDateTimeSchema,
  endAt: LocalDateTimeSchema,
  isFixed: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type CalendarEvent = z.infer<typeof CalendarEventSchema>;

export const TimeBlockDetailSchema = z.object({
  id: IdSchema,
  taskId: IdSchema.nullable(),
  taskTitle: z.string().nullable(),
  planId: IdSchema.nullable(),
  title: z.string(),
  startAt: LocalDateTimeSchema,
  endAt: LocalDateTimeSchema,
  durationMinutes: z.number().int().nonnegative(),
  isFixed: z.boolean(),
  status: TimeBlockStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type TimeBlockDetail = z.infer<typeof TimeBlockDetailSchema>;

export const SchedulingConflictSchema = z.object({
  sourceId: IdSchema,
  sourceTitle: z.string(),
  targetId: IdSchema,
  targetTitle: z.string(),
  targetKind: z.enum(['time_block', 'calendar_event']),
  startAt: z.string(),
  endAt: z.string(),
});
export type SchedulingConflict = z.infer<typeof SchedulingConflictSchema>;

export const DayWorkloadSummarySchema = z.object({
  date: IsoDateSchema,
  availableMinutes: z.number().int().nonnegative(),
  fixedMinutes: z.number().int().nonnegative(),
  plannedMinutes: z.number().int().nonnegative(),
  completedMinutes: z.number().int().nonnegative(),
  remainingCapacityMinutes: z.number().int(),
  isOverloaded: z.boolean(),
});
export type DayWorkloadSummary = z.infer<typeof DayWorkloadSummarySchema>;

export const PlannerOverviewRequestSchema = z
  .object({
    startDate: IsoDateSchema,
    days: z.number().int().min(1).max(14).optional(),
  })
  .strict();

export const PlannerOverviewResponseSchema = z.object({
  startDate: IsoDateSchema,
  endDate: IsoDateSchema,
  availabilityRules: z.array(AvailabilityRuleSchema),
  calendarEvents: z.array(CalendarEventSchema),
  timeBlocks: z.array(TimeBlockDetailSchema),
  conflicts: z.array(SchedulingConflictSchema),
  dayWorkloads: z.array(DayWorkloadSummarySchema),
  totalAvailableMinutes: z.number().int().nonnegative(),
  totalPlannedMinutes: z.number().int().nonnegative(),
  isOverloaded: z.boolean(),
});
export type PlannerOverview = z.infer<typeof PlannerOverviewResponseSchema>;

export const PlannerSetAvailabilityRuleRequestSchema = z
  .object({
    weekday: z.number().int().min(0).max(6),
    startTime: TimeStringSchema,
    endTime: TimeStringSchema,
    available: z.boolean(),
  })
  .strict();

export const PlannerCreateEventRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    startAt: LocalDateTimeSchema,
    endAt: LocalDateTimeSchema,
    isFixed: z.boolean().optional(),
  })
  .strict();

export const PlannerDeleteEventRequestSchema = z.object({ id: IdSchema }).strict();

export const PlannerCreateTimeBlockRequestSchema = z
  .object({
    taskId: IdSchema.nullable().optional(),
    title: z.string().trim().min(1).max(200),
    startAt: LocalDateTimeSchema,
    endAt: LocalDateTimeSchema,
    isFixed: z.boolean().optional(),
    allowOverlap: z.boolean().optional(),
  })
  .strict();

export const PlannerUpdateTimeBlockRequestSchema = z
  .object({
    id: IdSchema,
    title: z.string().trim().min(1).max(200).optional(),
    startAt: LocalDateTimeSchema.optional(),
    endAt: LocalDateTimeSchema.optional(),
    status: TimeBlockStatusSchema.optional(),
    isFixed: z.boolean().optional(),
    allowOverlap: z.boolean().optional(),
  })
  .strict();

export const PlannerDeleteTimeBlockRequestSchema = z.object({ id: IdSchema }).strict();

export const ProposedTimeBlockSchema = z.object({
  taskId: IdSchema,
  title: z.string(),
  startAt: LocalDateTimeSchema,
  endAt: LocalDateTimeSchema,
  durationMinutes: z.number().int().positive(),
  priority: z.string(),
});
export type ProposedTimeBlock = z.infer<typeof ProposedTimeBlockSchema>;

export const PlannerGenerateProposalRequestSchema = z
  .object({
    startDate: IsoDateSchema,
    days: z.number().int().min(1).max(7).optional(),
  })
  .strict();

export const PlannerProposalResponseSchema = z.object({
  startDate: IsoDateSchema,
  endDate: IsoDateSchema,
  proposedBlocks: z.array(ProposedTimeBlockSchema),
  unscheduledTasks: z.array(
    z.object({
      taskId: IdSchema,
      title: z.string(),
      estimatedMinutes: z.number().int().positive(),
      reason: z.string(),
    }),
  ),
  totalProposedMinutes: z.number().int().nonnegative(),
  remainingCapacityMinutes: z.number().int().nonnegative(),
  isOverloaded: z.boolean(),
  warnings: z.array(z.string()),
});
export type PlannerProposal = z.infer<typeof PlannerProposalResponseSchema>;

export const PlannerApplyProposalRequestSchema = z
  .object({
    blocks: z.array(
      z.object({
        taskId: IdSchema,
        title: z.string().trim().min(1).max(200),
        startAt: LocalDateTimeSchema,
        endAt: LocalDateTimeSchema,
      }),
    ),
    approve: z.literal(true),
  })
  .strict();

export const PlannerApplyProposalResponseSchema = z.object({
  appliedCount: z.number().int().nonnegative(),
});
