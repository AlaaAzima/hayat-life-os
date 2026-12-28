import { z } from 'zod';
import { IdSchema, IsoDateSchema } from './life';
import { MilestoneStatusSchema } from './goals';

export const ProjectStatusSchema = z.enum([
  'planned',
  'active',
  'on_hold',
  'completed',
  'archived',
]);
export type ProjectStatus = z.infer<typeof ProjectStatusSchema>;

export const ProjectMilestoneSchema = z.object({
  id: IdSchema,
  projectId: IdSchema,
  title: z.string(),
  dueDate: z.string().nullable(),
  status: MilestoneStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ProjectMilestone = z.infer<typeof ProjectMilestoneSchema>;

export const LinkedGoalRefSchema = z.object({
  id: IdSchema,
  title: z.string(),
});

export const ProjectDetailSchema = z.object({
  id: IdSchema,
  title: z.string(),
  description: z.string(),
  status: ProjectStatusSchema,
  deadline: z.string().nullable(),
  isDelayed: z.boolean(),
  progress: z.number().min(0).max(100),
  totalTasks: z.number().int().nonnegative(),
  completedTasks: z.number().int().nonnegative(),
  linkedGoals: z.array(LinkedGoalRefSchema),
  milestones: z.array(ProjectMilestoneSchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ProjectDetail = z.infer<typeof ProjectDetailSchema>;

export const ProjectsListRequestSchema = z
  .object({
    status: ProjectStatusSchema.optional(),
    goalId: IdSchema.optional(),
    includeArchived: z.boolean().optional(),
  })
  .strict();
export const ProjectsListResponseSchema = z.object({ projects: z.array(ProjectDetailSchema) });

export const ProjectsCreateRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    description: z.string().trim().max(2000).optional(),
    status: ProjectStatusSchema.optional(),
    deadline: IsoDateSchema.nullable().optional(),
    goalIds: z.array(IdSchema).optional(),
  })
  .strict();

export const ProjectsUpdateRequestSchema = z
  .object({
    id: IdSchema,
    title: z.string().trim().min(1).max(160).optional(),
    description: z.string().trim().max(2000).optional(),
    status: ProjectStatusSchema.optional(),
    deadline: IsoDateSchema.nullable().optional(),
    goalIds: z.array(IdSchema).optional(),
  })
  .strict();

export const ProjectsCreateMilestoneRequestSchema = z
  .object({
    projectId: IdSchema,
    title: z.string().trim().min(1).max(160),
    dueDate: IsoDateSchema.nullable().optional(),
  })
  .strict();

export const ProjectsUpdateMilestoneRequestSchema = z
  .object({
    id: IdSchema,
    title: z.string().trim().min(1).max(160).optional(),
    dueDate: IsoDateSchema.nullable().optional(),
    status: MilestoneStatusSchema.optional(),
  })
  .strict();

export const ProjectsDeleteMilestoneRequestSchema = z.object({ id: IdSchema }).strict();
