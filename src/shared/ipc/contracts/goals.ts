import { z } from 'zod';
import { IdSchema, IsoDateSchema } from './life';

export const GoalHorizonSchema = z.enum(['annual', 'quarterly', 'monthly']);
export type GoalHorizon = z.infer<typeof GoalHorizonSchema>;

export const GoalPrioritySchema = z.enum(['low', 'medium', 'high', 'critical']);
export type GoalPriority = z.infer<typeof GoalPrioritySchema>;

export const GoalStatusSchema = z.enum(['active', 'completed', 'paused', 'archived']);
export type GoalStatus = z.infer<typeof GoalStatusSchema>;

export const MilestoneStatusSchema = z.enum(['pending', 'completed']);
export type MilestoneStatus = z.infer<typeof MilestoneStatusSchema>;

export const GoalMilestoneSchema = z.object({
  id: IdSchema,
  goalId: IdSchema,
  title: z.string(),
  dueDate: z.string().nullable(),
  status: MilestoneStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type GoalMilestone = z.infer<typeof GoalMilestoneSchema>;

export const LinkedProjectRefSchema = z.object({
  id: IdSchema,
  title: z.string(),
  status: z.string(),
});

export const GoalDetailSchema = z.object({
  id: IdSchema,
  lifeAreaId: IdSchema,
  lifeAreaName: z.string(),
  title: z.string(),
  description: z.string(),
  horizon: GoalHorizonSchema,
  priority: GoalPrioritySchema,
  targetDate: z.string().nullable(),
  status: GoalStatusSchema,
  progress: z.number().min(0).max(100),
  isDelayed: z.boolean(),
  milestones: z.array(GoalMilestoneSchema),
  linkedProjects: z.array(LinkedProjectRefSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type GoalDetail = z.infer<typeof GoalDetailSchema>;

export const GoalsListRequestSchema = z
  .object({
    lifeAreaId: IdSchema.optional(),
    status: GoalStatusSchema.optional(),
    horizon: GoalHorizonSchema.optional(),
    includeArchived: z.boolean().optional(),
  })
  .strict();
export const GoalsListResponseSchema = z.object({ goals: z.array(GoalDetailSchema) });

export const GoalsCreateRequestSchema = z
  .object({
    lifeAreaId: IdSchema,
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().max(2000).optional(),
    horizon: GoalHorizonSchema.optional(),
    priority: GoalPrioritySchema.optional(),
    targetDate: IsoDateSchema.nullable().optional(),
  })
  .strict();

export const GoalsUpdateRequestSchema = z
  .object({
    id: IdSchema,
    lifeAreaId: IdSchema.optional(),
    title: z.string().trim().min(1).max(160).optional(),
    description: z.string().trim().max(2000).optional(),
    horizon: GoalHorizonSchema.optional(),
    priority: GoalPrioritySchema.optional(),
    targetDate: IsoDateSchema.nullable().optional(),
    status: GoalStatusSchema.optional(),
    progress: z.number().min(0).max(100).optional(),
  })
  .strict();

export const GoalsCreateMilestoneRequestSchema = z
  .object({
    goalId: IdSchema,
    title: z.string().trim().min(1).max(160),
    dueDate: IsoDateSchema.nullable().optional(),
  })
  .strict();

export const GoalsUpdateMilestoneRequestSchema = z
  .object({
    id: IdSchema,
    title: z.string().trim().min(1).max(160).optional(),
    dueDate: IsoDateSchema.nullable().optional(),
    status: MilestoneStatusSchema.optional(),
  })
  .strict();

export const GoalsDeleteMilestoneRequestSchema = z.object({ id: IdSchema }).strict();
