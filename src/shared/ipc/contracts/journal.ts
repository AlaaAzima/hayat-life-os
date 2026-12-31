import { z } from 'zod';
import { DeletedResponseSchema, IdSchema, IsoDateSchema } from './life';

export const JournalMoodSchema = z.enum(['energized', 'calm', 'neutral', 'stressed', 'tired']);
export type JournalMood = z.infer<typeof JournalMoodSchema>;

export const ReflectionReviewTypeSchema = z.enum(['weekly', 'monthly', 'quarterly', 'annual']);
export type ReflectionReviewType = z.infer<typeof ReflectionReviewTypeSchema>;

export const JournalEntryViewSchema = z.object({
  id: IdSchema,
  entryDate: IsoDateSchema,
  title: z.string(),
  content: z.string(),
  mood: JournalMoodSchema.nullable(),
  energyLevel: z.number().int().min(1).max(5).nullable(),
  dailyReflection: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type JournalEntryView = z.infer<typeof JournalEntryViewSchema>;

export const GratitudeEntryViewSchema = z.object({
  id: IdSchema,
  entryDate: IsoDateSchema,
  content: z.string(),
  createdAt: z.string(),
});
export type GratitudeEntryView = z.infer<typeof GratitudeEntryViewSchema>;

export const ReflectionReviewViewSchema = z.object({
  id: IdSchema,
  reviewType: ReflectionReviewTypeSchema,
  startDate: IsoDateSchema,
  endDate: IsoDateSchema,
  summary: z.string(),
  wins: z.string(),
  challenges: z.string(),
  nextFocus: z.string(),
  isAiGenerated: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ReflectionReviewView = z.infer<typeof ReflectionReviewViewSchema>;

export const PersonalNoteViewSchema = z.object({
  id: IdSchema,
  title: z.string(),
  content: z.string(),
  lifeAreaId: IdSchema.nullable(),
  lifeAreaName: z.string().nullable(),
  pinned: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type PersonalNoteView = z.infer<typeof PersonalNoteViewSchema>;

export const JournalOverviewRequestSchema = z
  .object({
    search: z.string().trim().max(120).optional(),
    reviewType: ReflectionReviewTypeSchema.optional(),
  })
  .strict();

export const JournalOverviewResponseSchema = z.object({
  entries: z.array(JournalEntryViewSchema),
  gratitudeEntries: z.array(GratitudeEntryViewSchema),
  reviews: z.array(ReflectionReviewViewSchema),
  notes: z.array(PersonalNoteViewSchema),
  summary: z.object({
    totalEntries: z.number().int().nonnegative(),
    totalGratitudeEntries: z.number().int().nonnegative(),
    totalReviews: z.number().int().nonnegative(),
    totalNotes: z.number().int().nonnegative(),
    averageEnergy: z.number().min(0).max(5).nullable(),
    latestMood: JournalMoodSchema.nullable(),
  }),
});
export type JournalOverview = z.infer<typeof JournalOverviewResponseSchema>;

export const JournalCreateEntryRequestSchema = z
  .object({
    entryDate: IsoDateSchema.optional(),
    title: z.string().trim().max(160).optional(),
    content: z.string().trim().min(1).max(10000),
    mood: JournalMoodSchema.nullable().optional(),
    energyLevel: z.number().int().min(1).max(5).nullable().optional(),
    dailyReflection: z.string().trim().max(4000).optional(),
  })
  .strict();

export const JournalUpdateEntryRequestSchema = z
  .object({
    id: IdSchema,
    entryDate: IsoDateSchema.optional(),
    title: z.string().trim().max(160).optional(),
    content: z.string().trim().min(1).max(10000).optional(),
    mood: JournalMoodSchema.nullable().optional(),
    energyLevel: z.number().int().min(1).max(5).nullable().optional(),
    dailyReflection: z.string().trim().max(4000).optional(),
  })
  .strict();

export const JournalCreateGratitudeRequestSchema = z
  .object({
    entryDate: IsoDateSchema.optional(),
    content: z.string().trim().min(1).max(1000),
  })
  .strict();

export const JournalCreateReviewRequestSchema = z
  .object({
    reviewType: ReflectionReviewTypeSchema,
    startDate: IsoDateSchema,
    endDate: IsoDateSchema,
    summary: z.string().trim().min(1).max(10000),
    wins: z.string().trim().max(4000).optional(),
    challenges: z.string().trim().max(4000).optional(),
    nextFocus: z.string().trim().max(4000).optional(),
    isAiGenerated: z.boolean().optional(),
  })
  .strict();

export const JournalUpdateReviewRequestSchema = z
  .object({
    id: IdSchema,
    summary: z.string().trim().min(1).max(10000).optional(),
    wins: z.string().trim().max(4000).optional(),
    challenges: z.string().trim().max(4000).optional(),
    nextFocus: z.string().trim().max(4000).optional(),
  })
  .strict();

export const JournalGenerateReviewDraftRequestSchema = z
  .object({
    reviewType: ReflectionReviewTypeSchema,
    startDate: IsoDateSchema,
    endDate: IsoDateSchema,
  })
  .strict();

export const JournalCreateNoteRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(160),
    content: z.string().trim().min(1).max(10000),
    lifeAreaId: IdSchema.nullable().optional(),
    pinned: z.boolean().optional(),
  })
  .strict();

export const JournalUpdateNoteRequestSchema = z
  .object({
    id: IdSchema,
    title: z.string().trim().min(1).max(160).optional(),
    content: z.string().trim().min(1).max(10000).optional(),
    lifeAreaId: IdSchema.nullable().optional(),
    pinned: z.boolean().optional(),
  })
  .strict();

export const JournalDeleteIdRequestSchema = z
  .object({
    id: IdSchema,
  })
  .strict();

export { DeletedResponseSchema as JournalDeletedResponseSchema };
