import { z } from 'zod';
import { IdSchema, IsoDateSchema } from './life';

export const FocusSessionStatusSchema = z.enum(['active', 'paused', 'completed', 'interrupted']);
export type FocusSessionStatus = z.infer<typeof FocusSessionStatusSchema>;

export const FocusInterruptionKindSchema = z.enum(['interruption', 'distraction']);
export type FocusInterruptionKind = z.infer<typeof FocusInterruptionKindSchema>;

export const FocusInterruptionSchema = z.object({
  id: IdSchema,
  sessionId: IdSchema,
  kind: FocusInterruptionKindSchema,
  reason: z.string(),
  occurredAt: z.string(),
});
export type FocusInterruption = z.infer<typeof FocusInterruptionSchema>;

export const FocusSessionDetailSchema = z.object({
  id: IdSchema,
  taskId: IdSchema.nullable(),
  taskTitle: z.string().nullable(),
  taskEstimatedMinutes: z.number().int().nullable(),
  taskActualMinutes: z.number().int().nonnegative().nullable(),
  title: z.string(),
  targetMinutes: z.number().int().positive(),
  startedAt: z.string(),
  lastResumedAt: z.string().nullable(),
  pausedAt: z.string().nullable(),
  endedAt: z.string().nullable(),
  accumulatedSeconds: z.number().int().nonnegative(),
  durationMinutes: z.number().int().nonnegative(),
  status: FocusSessionStatusSchema,
  interruptions: z.array(FocusInterruptionSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type FocusSessionDetail = z.infer<typeof FocusSessionDetailSchema>;

export const FocusStateResponseSchema = z.object({
  currentSession: FocusSessionDetailSchema.nullable(),
  sessions: z.array(FocusSessionDetailSchema),
  todayMinutes: z.number().int().nonnegative(),
  todaySessionCount: z.number().int().nonnegative(),
  todayInterruptionCount: z.number().int().nonnegative(),
});
export type FocusStateResponse = z.infer<typeof FocusStateResponseSchema>;

export const FocusListRequestSchema = z
  .object({
    date: IsoDateSchema.optional(),
    limit: z.number().int().min(1).max(100).optional(),
  })
  .strict();

export const FocusStartRequestSchema = z
  .object({
    taskId: IdSchema.nullable().optional(),
    title: z.string().trim().min(1).max(160).optional(),
    targetMinutes: z.number().int().min(1).max(240).optional(),
  })
  .strict();

export const FocusSessionIdRequestSchema = z.object({ sessionId: IdSchema }).strict();

export const FocusStopRequestSchema = z
  .object({
    sessionId: IdSchema,
    outcome: z.enum(['completed', 'interrupted']).optional(),
  })
  .strict();

export const FocusLogInterruptionRequestSchema = z
  .object({
    sessionId: IdSchema,
    kind: FocusInterruptionKindSchema,
    reason: z.string().trim().min(1).max(300),
  })
  .strict();
