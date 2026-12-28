import { z } from 'zod';

export const IsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must use YYYY-MM-DD.');
export const IdSchema = z.string().min(1);

export const LifeAreaStatusSchema = z.enum(['active', 'archived']);
export type LifeAreaStatus = z.infer<typeof LifeAreaStatusSchema>;

export const LifeAreaSchema = z.object({
  id: IdSchema,
  name: z.string(),
  description: z.string(),
  icon: z.string().nullable(),
  importanceWeight: z.number(),
  status: LifeAreaStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type LifeArea = z.infer<typeof LifeAreaSchema>;

export const LifeAreaSummarySchema = LifeAreaSchema.extend({
  goalCount: z.number().int().nonnegative(),
  activeGoalCount: z.number().int().nonnegative(),
  completedGoalCount: z.number().int().nonnegative(),
  averageGoalProgress: z.number().min(0).max(100),
  openTaskCount: z.number().int().nonnegative(),
});
export type LifeAreaSummary = z.infer<typeof LifeAreaSummarySchema>;

export const LifeVisionSchema = z.object({
  id: IdSchema,
  title: z.string(),
  content: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type LifeVision = z.infer<typeof LifeVisionSchema>;

export const LifeListAreasRequestSchema = z
  .object({ includeArchived: z.boolean().optional() })
  .strict();
export const LifeListAreasResponseSchema = z.object({ areas: z.array(LifeAreaSummarySchema) });

export const LifeCreateAreaRequestSchema = z
  .object({
    name: z.string().trim().min(1).max(80),
    description: z.string().trim().max(500).optional(),
    icon: z.string().trim().max(40).nullable().optional(),
    importanceWeight: z.number().min(0.5).max(10).optional(),
  })
  .strict();

export const LifeUpdateAreaRequestSchema = z
  .object({
    id: IdSchema,
    name: z.string().trim().min(1).max(80).optional(),
    description: z.string().trim().max(500).optional(),
    icon: z.string().trim().max(40).nullable().optional(),
    importanceWeight: z.number().min(0.5).max(10).optional(),
    status: LifeAreaStatusSchema.optional(),
  })
  .strict();

export const LifeListVisionsResponseSchema = z.object({ visions: z.array(LifeVisionSchema) });

export const LifeCreateVisionRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    content: z.string().trim().min(1).max(5000),
  })
  .strict();

export const LifeUpdateVisionRequestSchema = z
  .object({
    id: IdSchema,
    title: z.string().trim().min(1).max(120).optional(),
    content: z.string().trim().min(1).max(5000).optional(),
  })
  .strict();

export const LifeDeleteVisionRequestSchema = z.object({ id: IdSchema }).strict();
export const DeletedResponseSchema = z.object({ deleted: z.literal(true) });
