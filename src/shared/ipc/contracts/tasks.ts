import { z } from 'zod';
import { IdSchema, IsoDateSchema, LifeAreaSummarySchema } from './life';
import { GoalDetailSchema } from './goals';
import { ProjectDetailSchema } from './projects';
import { TimeBlockDetailSchema } from './planner';
import { HabitDetailSchema } from './habits';
import { FocusSessionDetailSchema } from './focus';

export const TaskPrioritySchema = z.enum(['low', 'medium', 'high', 'urgent']);
export type TaskPriority = z.infer<typeof TaskPrioritySchema>;

export const TaskStatusSchema = z.enum([
  'inbox',
  'pending',
  'scheduled',
  'in_progress',
  'completed',
  'postponed',
  'cancelled',
]);
export type TaskStatus = z.infer<typeof TaskStatusSchema>;

export const TaskViewFilterSchema = z.enum(['inbox', 'all', 'upcoming', 'overdue', 'completed']);
export type TaskViewFilter = z.infer<typeof TaskViewFilterSchema>;

export const TaskTagSchema = z.object({
  id: IdSchema,
  name: z.string(),
});
export type TaskTag = z.infer<typeof TaskTagSchema>;

export const TaskHistoryEntrySchema = z.object({
  id: IdSchema,
  taskId: IdSchema,
  oldStatus: z.string().nullable(),
  newStatus: z.string(),
  oldDueDate: z.string().nullable(),
  newDueDate: z.string().nullable(),
  reason: z.string().nullable(),
  createdAt: z.string(),
});
export type TaskHistoryEntry = z.infer<typeof TaskHistoryEntrySchema>;

export const TaskDependencyRefSchema = z.object({
  id: IdSchema,
  title: z.string(),
  status: TaskStatusSchema,
});

export const TaskDetailSchema = z.object({
  id: IdSchema,
  projectId: IdSchema.nullable(),
  projectTitle: z.string().nullable(),
  lifeAreaId: IdSchema.nullable(),
  lifeAreaName: z.string().nullable(),
  title: z.string(),
  description: z.string(),
  priority: TaskPrioritySchema,
  status: TaskStatusSchema,
  dueDate: z.string().nullable(),
  originalDueDate: z.string().nullable(),
  estimatedMinutes: z.number().int().positive().nullable(),
  actualMinutes: z.number().int().nonnegative(),
  completedAt: z.string().nullable(),
  isOverdue: z.boolean(),
  tags: z.array(TaskTagSchema),
  dependsOn: z.array(TaskDependencyRefSchema),
  history: z.array(TaskHistoryEntrySchema),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type TaskDetail = z.infer<typeof TaskDetailSchema>;

export const TasksListRequestSchema = z
  .object({
    view: TaskViewFilterSchema.optional(),
    status: TaskStatusSchema.optional(),
    priority: TaskPrioritySchema.optional(),
    lifeAreaId: IdSchema.optional(),
    projectId: IdSchema.optional(),
    tagName: z.string().trim().min(1).optional(),
    search: z.string().trim().max(120).optional(),
  })
  .strict();

export const TasksListResponseSchema = z.object({
  tasks: z.array(TaskDetailSchema),
  tags: z.array(TaskTagSchema),
});

export const TasksCreateRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(200),
    description: z.string().trim().max(4000).optional(),
    priority: TaskPrioritySchema.optional(),
    status: TaskStatusSchema.optional(),
    lifeAreaId: IdSchema.nullable().optional(),
    projectId: IdSchema.nullable().optional(),
    dueDate: IsoDateSchema.nullable().optional(),
    estimatedMinutes: z.number().int().min(1).max(1440).nullable().optional(),
    tagNames: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  })
  .strict();

export const TasksUpdateRequestSchema = z
  .object({
    id: IdSchema,
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(4000).optional(),
    priority: TaskPrioritySchema.optional(),
    status: TaskStatusSchema.optional(),
    lifeAreaId: IdSchema.nullable().optional(),
    projectId: IdSchema.nullable().optional(),
    dueDate: IsoDateSchema.nullable().optional(),
    estimatedMinutes: z.number().int().min(1).max(1440).nullable().optional(),
    actualMinutes: z.number().int().min(0).max(100000).optional(),
    tagNames: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
    reason: z.string().trim().max(300).optional(),
  })
  .strict();

export const TasksPostponeRequestSchema = z
  .object({
    id: IdSchema,
    newDueDate: IsoDateSchema,
    reason: z.string().trim().min(1).max(300),
  })
  .strict();

export const TasksDependencyRequestSchema = z
  .object({
    taskId: IdSchema,
    dependsOnTaskId: IdSchema,
  })
  .strict();

export const TasksDeleteRequestSchema = z.object({ id: IdSchema }).strict();

export const OverviewSummaryResponseSchema = z.object({
  todayDate: IsoDateSchema,
  counts: z.object({
    activeLifeAreas: z.number().int().nonnegative(),
    activeGoals: z.number().int().nonnegative(),
    delayedGoals: z.number().int().nonnegative(),
    activeProjects: z.number().int().nonnegative(),
    inboxTasks: z.number().int().nonnegative(),
    openTasks: z.number().int().nonnegative(),
    overdueTasks: z.number().int().nonnegative(),
    completedTasks: z.number().int().nonnegative(),
    todayAvailableMinutes: z.number().int().nonnegative(),
    todayPlannedMinutes: z.number().int().nonnegative(),
    todayFocusMinutes: z.number().int().nonnegative(),
    todayHabitsScheduled: z.number().int().nonnegative(),
    todayHabitsCompleted: z.number().int().nonnegative(),
  }),
  lifeAreas: z.array(LifeAreaSummarySchema),
  activeGoals: z.array(GoalDetailSchema),
  activeProjects: z.array(ProjectDetailSchema),
  overdueTasks: z.array(TaskDetailSchema),
  upcomingTasks: z.array(TaskDetailSchema),
  todayTimeBlocks: z.array(TimeBlockDetailSchema),
  todayHabits: z.array(HabitDetailSchema),
  activeFocusSession: FocusSessionDetailSchema.nullable(),
});
export type OverviewSummary = z.infer<typeof OverviewSummaryResponseSchema>;
