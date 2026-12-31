import { Client } from '@modelcontextprotocol/client';
import { InMemoryTransport, McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';
import {
  GoalHorizonSchema,
  GoalPrioritySchema,
  HabitRecurrenceRuleSchema,
  IsoDateSchema,
  JournalMoodSchema,
  LifeCreateAreaRequestSchema,
  ProjectStatusSchema,
  ReflectionReviewTypeSchema,
  TaskPrioritySchema,
  TaskStatusSchema,
  type AiPermissionTier,
  type AiToolInfo,
} from '@shared/ipc/contracts';
import type { AnalyticsService } from '../services/analytics.service';
import { addDaysToIsoDate, formatLocalIsoDate } from '../services/date-utils';
import type { GoalsService } from '../services/goals.service';
import type { HabitsService } from '../services/habits.service';
import type { JournalService } from '../services/journal.service';
import type { LifeService } from '../services/life.service';
import type { OverviewService } from '../services/overview.service';
import type { PlannerService } from '../services/planner.service';
import type { ProjectsService } from '../services/projects.service';
import type { TasksService } from '../services/tasks.service';
import type { WellbeingService } from '../services/wellbeing.service';

export interface HayatMcpServices {
  readonly lifeService: LifeService;
  readonly goalsService: GoalsService;
  readonly projectsService: ProjectsService;
  readonly tasksService: TasksService;
  readonly plannerService: PlannerService;
  readonly habitsService: HabitsService;
  readonly overviewService: OverviewService;
  readonly analyticsService: AnalyticsService;
  readonly wellbeingService?: WellbeingService;
  readonly journalService?: JournalService;
}

export const HAYAT_MCP_TOOLS: ReadonlyArray<AiToolInfo> = [
  {
    name: 'get_life_overview',
    description: 'Retrieves a summary of life areas, goals, tasks, today schedule, and habits.',
    permissionTier: 'read',
  },
  {
    name: 'get_goals',
    description: 'Retrieves goals, milestones, and delay statuses.',
    permissionTier: 'read',
  },
  {
    name: 'get_projects',
    description: 'Retrieves projects, progress, and linked goals.',
    permissionTier: 'read',
  },
  {
    name: 'get_tasks',
    description: 'Retrieves tasks filtered by view, priority, or keyword.',
    permissionTier: 'read',
  },
  {
    name: 'get_weekly_availability',
    description: 'Retrieves availability rules, fixed events, and workload capacity.',
    permissionTier: 'read',
  },
  {
    name: 'get_habit_summary',
    description: 'Retrieves habits, streaks, completion rates, and routines.',
    permissionTier: 'read',
  },
  {
    name: 'analyze_productivity',
    description: 'Analyzes planned vs. actual hours, overdue tasks, and life-area balance.',
    permissionTier: 'read',
  },
  {
    name: 'get_wellbeing_summary',
    description:
      'Retrieves digital wellbeing screen time, targets, distractions, and phone-free sessions.',
    permissionTier: 'read',
  },
  {
    name: 'get_journal_summary',
    description:
      'Retrieves recent journal entries, mood/energy trends, gratitude, reviews, and notes.',
    permissionTier: 'read',
  },
  {
    name: 'create_life_area',
    description: 'Creates a new life area after user approval.',
    permissionTier: 'reversible_write',
  },
  {
    name: 'create_goal',
    description: 'Creates a new goal linked to a life area after user approval.',
    permissionTier: 'reversible_write',
  },
  {
    name: 'create_project',
    description: 'Creates a new project after user approval.',
    permissionTier: 'reversible_write',
  },
  {
    name: 'create_task',
    description: 'Creates a new task in Inbox or organized list after user approval.',
    permissionTier: 'reversible_write',
  },
  {
    name: 'update_task',
    description: 'Updates task status, priority, or due date after user approval.',
    permissionTier: 'reversible_write',
  },
  {
    name: 'reschedule_task',
    description: 'Postpones and reschedules a task with a reason after user approval.',
    permissionTier: 'reversible_write',
  },
  {
    name: 'apply_weekly_plan',
    description: 'Applies an approved planning schedule into time blocks.',
    permissionTier: 'destructive',
  },
  {
    name: 'create_habit',
    description: 'Creates a new tracked habit after user approval.',
    permissionTier: 'reversible_write',
  },
  {
    name: 'create_journal_entry',
    description: 'Creates a journal reflection entry after user approval.',
    permissionTier: 'reversible_write',
  },
  {
    name: 'generate_review_draft',
    description:
      'Generates and stores a periodic review draft from real metrics after user approval.',
    permissionTier: 'reversible_write',
  },
];

const TOOL_TIERS = new Map<string, AiPermissionTier>(
  HAYAT_MCP_TOOLS.map((t) => [t.name, t.permissionTier]),
);

export function getMcpToolTier(toolName: string): AiPermissionTier | undefined {
  return TOOL_TIERS.get(toolName);
}

export const MCP_ACTION_PAYLOAD_SCHEMAS = {
  create_life_area: LifeCreateAreaRequestSchema,
  create_goal: z
    .object({
      lifeAreaId: z.string().min(1),
      title: z.string().trim().min(1).max(160),
      description: z.string().trim().max(2000).optional(),
      horizon: GoalHorizonSchema.optional(),
      priority: GoalPrioritySchema.optional(),
      targetDate: IsoDateSchema.nullable().optional(),
    })
    .strict(),
  create_project: z
    .object({
      title: z.string().trim().min(1).max(160),
      description: z.string().trim().max(2000).optional(),
      status: ProjectStatusSchema.optional(),
      deadline: IsoDateSchema.nullable().optional(),
      goalIds: z.array(z.string().min(1)).optional(),
    })
    .strict(),
  create_task: z
    .object({
      title: z.string().trim().min(1).max(200),
      description: z.string().trim().max(4000).optional(),
      priority: TaskPrioritySchema.optional(),
      status: TaskStatusSchema.optional(),
      lifeAreaId: z.string().min(1).nullable().optional(),
      projectId: z.string().min(1).nullable().optional(),
      dueDate: IsoDateSchema.nullable().optional(),
      estimatedMinutes: z.number().int().min(1).max(1440).nullable().optional(),
    })
    .strict(),
  update_task: z
    .object({
      id: z.string().min(1),
      title: z.string().trim().min(1).max(200).optional(),
      priority: TaskPrioritySchema.optional(),
      status: TaskStatusSchema.optional(),
      dueDate: IsoDateSchema.nullable().optional(),
    })
    .strict(),
  reschedule_task: z
    .object({
      id: z.string().min(1),
      newDueDate: IsoDateSchema,
      reason: z.string().trim().min(1).max(300),
    })
    .strict(),
  apply_weekly_plan: z
    .object({
      blocks: z
        .array(
          z.object({
            taskId: z.string().min(1),
            title: z.string().trim().min(1).max(200),
            startAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/),
            endAt: z.string().regex(/^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/),
          }),
        )
        .min(1),
    })
    .strict(),
  create_habit: z
    .object({
      name: z.string().trim().min(1).max(120),
      lifeAreaId: z.string().min(1).nullable().optional(),
      recurrenceRule: HabitRecurrenceRuleSchema.optional(),
      targetValue: z.number().positive().max(10000).optional(),
      unit: z.string().trim().min(1).max(30).optional(),
    })
    .strict(),
  create_journal_entry: z
    .object({
      entryDate: IsoDateSchema.optional(),
      title: z.string().trim().max(160).optional(),
      content: z.string().trim().min(1).max(10000),
      mood: JournalMoodSchema.nullable().optional(),
      energyLevel: z.number().int().min(1).max(5).nullable().optional(),
      dailyReflection: z.string().trim().max(4000).optional(),
    })
    .strict(),
  generate_review_draft: z
    .object({
      reviewType: ReflectionReviewTypeSchema,
      startDate: IsoDateSchema,
      endDate: IsoDateSchema,
    })
    .strict(),
} as const;

export type McpActionToolName = keyof typeof MCP_ACTION_PAYLOAD_SCHEMAS;

function toJsonToolResult(data: unknown): { content: Array<{ type: 'text'; text: string }> } {
  return {
    content: [{ type: 'text', text: JSON.stringify(data) }],
  };
}

export class HayatMcpHost {
  private readonly server: McpServer;
  private readonly client: Client;
  private connected = false;
  private connectPromise: Promise<void> | null = null;

  constructor(private readonly services: HayatMcpServices) {
    this.server = new McpServer({ name: 'hayat-mcp-server', version: '1.0.0' });
    this.client = new Client({ name: 'hayat-ai-orchestrator', version: '1.0.0' });
    this.registerTools();
  }

  private registerTools(): void {
    // Read-only tools (delegating strictly to application services)
    this.server.registerTool(
      'get_life_overview',
      {
        description: 'Retrieves a summary of life areas, goals, tasks, today schedule, and habits.',
        inputSchema: z.object({}).strict(),
      },
      async () => toJsonToolResult(this.services.overviewService.getSummary()),
    );

    this.server.registerTool(
      'get_goals',
      {
        description: 'Retrieves goals and their milestone statuses.',
        inputSchema: z
          .object({
            lifeAreaId: z.string().optional(),
            includeArchived: z.boolean().optional(),
          })
          .strict(),
      },
      async (args) => toJsonToolResult(this.services.goalsService.listGoals(args)),
    );

    this.server.registerTool(
      'get_projects',
      {
        description: 'Retrieves projects and linked goals.',
        inputSchema: z
          .object({
            includeArchived: z.boolean().optional(),
          })
          .strict(),
      },
      async (args) => toJsonToolResult(this.services.projectsService.listProjects(args)),
    );

    this.server.registerTool(
      'get_tasks',
      {
        description: 'Retrieves tasks using view or search filters.',
        inputSchema: z
          .object({
            view: z.enum(['inbox', 'all', 'upcoming', 'overdue', 'completed']).optional(),
            search: z.string().optional(),
          })
          .strict(),
      },
      async (args) => toJsonToolResult(this.services.tasksService.listTasks(args)),
    );

    this.server.registerTool(
      'get_weekly_availability',
      {
        description: 'Retrieves weekly availability rules, fixed events, and workload capacity.',
        inputSchema: z
          .object({
            startDate: IsoDateSchema.optional(),
            days: z.number().int().min(1).max(14).optional(),
          })
          .strict(),
      },
      async (args) =>
        toJsonToolResult(
          this.services.plannerService.getOverview({
            startDate: args.startDate ?? formatLocalIsoDate(),
            days: args.days ?? 7,
          }),
        ),
    );

    this.server.registerTool(
      'get_habit_summary',
      {
        description: 'Retrieves habits, streaks, completion rates, and routines.',
        inputSchema: z.object({}).strict(),
      },
      async () => toJsonToolResult(this.services.habitsService.listHabits({})),
    );

    this.server.registerTool(
      'analyze_productivity',
      {
        description: 'Returns analytics metrics across planned vs. actual hours and life areas.',
        inputSchema: z
          .object({
            startDate: IsoDateSchema.optional(),
            endDate: IsoDateSchema.optional(),
            lifeAreaId: z.string().optional(),
          })
          .strict(),
      },
      async (args) => {
        const endDate = args.endDate ?? formatLocalIsoDate();
        const startDate = args.startDate ?? addDaysToIsoDate(endDate, -13);
        return toJsonToolResult(
          this.services.analyticsService.getReport({
            startDate,
            endDate,
            ...(args.lifeAreaId ? { lifeAreaId: args.lifeAreaId } : {}),
          }),
        );
      },
    );

    this.server.registerTool(
      'get_wellbeing_summary',
      {
        description:
          'Retrieves digital wellbeing screen time, limits, distractions, and phone-free sessions.',
        inputSchema: z
          .object({
            startDate: IsoDateSchema.optional(),
            endDate: IsoDateSchema.optional(),
          })
          .strict(),
      },
      async (args) => {
        if (!this.services.wellbeingService) {
          throw new Error('Wellbeing service is not wired.');
        }
        return toJsonToolResult(this.services.wellbeingService.getOverview(args));
      },
    );

    this.server.registerTool(
      'get_journal_summary',
      {
        description:
          'Retrieves journal entries, gratitude entries, periodic reviews, and personal notes.',
        inputSchema: z
          .object({
            search: z.string().optional(),
            reviewType: ReflectionReviewTypeSchema.optional(),
          })
          .strict(),
      },
      async (args) => {
        if (!this.services.journalService) {
          throw new Error('Journal service is not wired.');
        }
        return toJsonToolResult(this.services.journalService.getOverview(args));
      },
    );

    // Action tools (executed via MCP only after explicit user approval)
    this.server.registerTool(
      'create_life_area',
      {
        description: 'Creates a new life area.',
        inputSchema: MCP_ACTION_PAYLOAD_SCHEMAS.create_life_area,
      },
      async (args) => toJsonToolResult(this.services.lifeService.createArea(args)),
    );

    this.server.registerTool(
      'create_goal',
      {
        description: 'Creates a new goal linked to a life area.',
        inputSchema: MCP_ACTION_PAYLOAD_SCHEMAS.create_goal,
      },
      async (args) => toJsonToolResult(this.services.goalsService.createGoal(args)),
    );

    this.server.registerTool(
      'create_project',
      {
        description: 'Creates a new project.',
        inputSchema: MCP_ACTION_PAYLOAD_SCHEMAS.create_project,
      },
      async (args) => toJsonToolResult(this.services.projectsService.createProject(args)),
    );

    this.server.registerTool(
      'create_task',
      {
        description: 'Creates a new task.',
        inputSchema: MCP_ACTION_PAYLOAD_SCHEMAS.create_task,
      },
      async (args) => toJsonToolResult(this.services.tasksService.createTask(args)),
    );

    this.server.registerTool(
      'update_task',
      {
        description: 'Updates task properties.',
        inputSchema: MCP_ACTION_PAYLOAD_SCHEMAS.update_task,
      },
      async (args) => toJsonToolResult(this.services.tasksService.updateTask(args)),
    );

    this.server.registerTool(
      'reschedule_task',
      {
        description: 'Postpones and reschedules a task with a reason.',
        inputSchema: MCP_ACTION_PAYLOAD_SCHEMAS.reschedule_task,
      },
      async (args) => toJsonToolResult(this.services.tasksService.postponeTask(args)),
    );

    this.server.registerTool(
      'apply_weekly_plan',
      {
        description: 'Applies an approved weekly planning proposal.',
        inputSchema: MCP_ACTION_PAYLOAD_SCHEMAS.apply_weekly_plan,
      },
      async (args) =>
        toJsonToolResult(
          this.services.plannerService.applyProposal({
            blocks: args.blocks,
            approve: true,
          }),
        ),
    );

    this.server.registerTool(
      'create_habit',
      {
        description: 'Creates a tracked habit.',
        inputSchema: MCP_ACTION_PAYLOAD_SCHEMAS.create_habit,
      },
      async (args) => toJsonToolResult(this.services.habitsService.createHabit(args)),
    );

    this.server.registerTool(
      'create_journal_entry',
      {
        description: 'Creates a journal reflection entry.',
        inputSchema: MCP_ACTION_PAYLOAD_SCHEMAS.create_journal_entry,
      },
      async (args) => {
        if (!this.services.journalService) {
          throw new Error('Journal service is not wired.');
        }
        return toJsonToolResult(this.services.journalService.createEntry(args));
      },
    );

    this.server.registerTool(
      'generate_review_draft',
      {
        description: 'Generates a periodic review draft from real persisted records.',
        inputSchema: MCP_ACTION_PAYLOAD_SCHEMAS.generate_review_draft,
      },
      async (args) => {
        if (!this.services.journalService) {
          throw new Error('Journal service is not wired.');
        }
        return toJsonToolResult(this.services.journalService.generateReviewDraft(args));
      },
    );
  }

  async ensureConnected(): Promise<void> {
    if (this.connected) {
      return;
    }
    if (!this.connectPromise) {
      this.connectPromise = (async () => {
        const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
        await this.server.connect(serverTransport);
        await this.client.connect(clientTransport);
        this.connected = true;
      })();
    }
    await this.connectPromise;
  }

  async listRegisteredTools(): Promise<AiToolInfo[]> {
    await this.ensureConnected();
    const result = await this.client.listTools();
    return result.tools.map((tool) => ({
      name: tool.name,
      description: tool.description ?? '',
      permissionTier: getMcpToolTier(tool.name) ?? 'read',
    }));
  }

  async callTool<T = Record<string, unknown>>(
    name: string,
    args: Record<string, unknown> = {},
  ): Promise<T> {
    await this.ensureConnected();
    const result = await this.client.callTool({
      name,
      arguments: args,
    });
    if (result.isError) {
      const errorText = result.content
        .map((c) => ('text' in c ? c.text : ''))
        .filter(Boolean)
        .join(' ');
      throw new Error(errorText || `MCP tool '${name}' failed.`);
    }
    const textContent = result.content.find(
      (c): c is { type: 'text'; text: string } => c.type === 'text',
    );
    if (!textContent) {
      return {} as T;
    }
    return JSON.parse(textContent.text) as T;
  }

  async close(): Promise<void> {
    if (!this.connected) {
      return;
    }
    await Promise.allSettled([this.client.close(), this.server.close()]);
    this.connected = false;
    this.connectPromise = null;
  }
}
