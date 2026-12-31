import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type {
  AiActionView,
  AiConversationSummary,
  AiMessageView,
  AiProviderConfigView,
  AiStateResponse,
  AnalyticsReport,
  GoalDetail,
  IpcRequest,
  OverviewSummary,
  PlannerProposal,
  TaskDetail,
} from '@shared/ipc/contracts';
import type { IPC_CHANNELS } from '@shared/ipc/channels';
import { AppError } from '../db/errors';
import {
  MCP_ACTION_PAYLOAD_SCHEMAS,
  getMcpToolTier,
  type HayatMcpHost,
  type McpActionToolName,
} from '../mcp/hayat-mcp-server';
import {
  mapActionRowToView,
  safeJsonParseRecord,
  safeJsonParseStringArray,
  type AiMessageRow,
  type AiProviderConfigRow,
  type AiRepository,
} from '../repositories/ai.repository';
import type { SecretStore } from '../security/secrets';
import { addDaysToIsoDate, formatLocalIsoDate } from './date-utils';
import type { PlannerService } from './planner.service';

const ExternalModelOutputSchema = z.object({
  answer: z.string().min(1),
  facts: z.array(z.string()).default([]),
  assumptions: z.array(z.string()).default([]),
  proposedActions: z
    .array(
      z.object({
        toolName: z.enum([
          'create_life_area',
          'create_goal',
          'create_project',
          'create_task',
          'update_task',
          'reschedule_task',
          'apply_weekly_plan',
          'create_habit',
          'create_journal_entry',
          'generate_review_draft',
        ]),
        summary: z.string().min(1),
        reasoning: z.string().min(1),
        payload: z.record(z.string(), z.unknown()),
      }),
    )
    .default([]),
});

interface ProposedActionDraft {
  readonly toolName: McpActionToolName;
  readonly summary: string;
  readonly reasoning: string;
  readonly payload: Record<string, unknown>;
}

interface AssistantTurnResult {
  readonly content: string;
  readonly facts: string[];
  readonly assumptions: string[];
  readonly proposedActions: ProposedActionDraft[];
}

export type FetchLike = typeof fetch;

function mapMessageRowToView(row: AiMessageRow): AiMessageView {
  return {
    id: row.id,
    conversationId: row.conversationId,
    role: row.role,
    content: row.content,
    facts: safeJsonParseStringArray(row.factsJson),
    assumptions: safeJsonParseStringArray(row.assumptionsJson),
    createdAt: row.createdAt,
  };
}

function isAllowedProviderUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol === 'https:') {
      return true;
    }
    return (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    );
  } catch {
    return false;
  }
}

export class AiService {
  constructor(
    private readonly aiRepository: AiRepository,
    private readonly mcpHost: HayatMcpHost,
    private readonly plannerService: PlannerService,
    private readonly secretStore: SecretStore,
    private readonly fetchImpl: FetchLike = fetch,
    private readonly getToday: () => string = () => formatLocalIsoDate(),
  ) {}

  private ensureDefaultConfig(): AiProviderConfigRow {
    const existing = this.aiRepository.getDefaultConfig();
    if (existing) {
      return existing;
    }
    const now = new Date().toISOString();
    return this.aiRepository.upsertDefaultConfig({
      id: 'default',
      providerType: 'local_assistant',
      displayName: 'HAYAT Local Intelligence (Offline)',
      baseUrl: null,
      model: 'hayat-local-v1',
      encryptedApiKey: null,
      allowExternalCalls: false,
      createdAt: now,
      updatedAt: now,
    });
  }

  private toConfigView(row: AiProviderConfigRow): AiProviderConfigView {
    return {
      id: row.id,
      providerType: row.providerType,
      displayName: row.displayName,
      baseUrl: row.baseUrl,
      model: row.model,
      hasApiKey: Boolean(row.encryptedApiKey),
      encryptionAvailable: this.secretStore.isEncryptionAvailable(),
      allowExternalCalls: row.allowExternalCalls,
      updatedAt: row.updatedAt,
    };
  }

  async getState(
    input: IpcRequest<typeof IPC_CHANNELS.AI_GET_STATE> = {},
  ): Promise<AiStateResponse> {
    const configRow = this.ensureDefaultConfig();
    const mcpTools = await this.mcpHost.listRegisteredTools();
    const conversations = this.aiRepository.listConversations();
    const activeConversationId =
      input.conversationId && conversations.some((c) => c.id === input.conversationId)
        ? input.conversationId
        : (conversations[0]?.id ?? null);

    const messages = activeConversationId
      ? this.aiRepository.listMessages(activeConversationId).map(mapMessageRowToView)
      : [];
    const actions = this.aiRepository
      .listActions(activeConversationId ?? undefined)
      .map(mapActionRowToView);
    const auditLogs = this.aiRepository.listAuditLogs(100).map((row) => ({
      id: row.id,
      actor: row.actor,
      action: row.action,
      entityType: row.entityType,
      entityId: row.entityId,
      details: safeJsonParseRecord(row.detailsJson),
      createdAt: row.createdAt,
    }));

    return {
      config: this.toConfigView(configRow),
      mcpTools,
      conversations,
      activeConversationId,
      messages,
      actions,
      auditLogs,
    };
  }

  updateConfig(input: IpcRequest<typeof IPC_CHANNELS.AI_UPDATE_CONFIG>): AiProviderConfigView {
    const existing = this.ensureDefaultConfig();
    const baseUrl = input.baseUrl !== undefined ? input.baseUrl : existing.baseUrl;

    if (input.providerType === 'openai_compatible') {
      if (!baseUrl || !isAllowedProviderUrl(baseUrl)) {
        throw new AppError(
          'VALIDATION_ERROR',
          'External provider base URL must use HTTPS (or http://localhost for local models).',
        );
      }
      if (!input.allowExternalCalls) {
        throw new AppError(
          'VALIDATION_ERROR',
          'External provider calls require explicit opt-in consent.',
        );
      }
    }

    let encryptedApiKey = existing.encryptedApiKey;
    if (input.clearApiKey) {
      encryptedApiKey = null;
    } else if (input.apiKey && input.apiKey.trim().length > 0) {
      encryptedApiKey = this.secretStore.encrypt(input.apiKey.trim());
    }

    const updated = this.aiRepository.upsertDefaultConfig({
      id: 'default',
      providerType: input.providerType,
      displayName:
        input.displayName ??
        (input.providerType === 'local_assistant'
          ? 'HAYAT Local Intelligence (Offline)'
          : 'OpenAI-Compatible Provider'),
      baseUrl: baseUrl ?? null,
      model:
        input.model ??
        (input.providerType === 'local_assistant' ? 'hayat-local-v1' : 'gpt-4o-mini'),
      encryptedApiKey,
      allowExternalCalls: input.allowExternalCalls,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    });

    this.aiRepository.addAuditLog({
      id: randomUUID(),
      actor: 'user',
      action: 'ai.config.updated',
      entityType: 'ai_provider_config',
      entityId: updated.id,
      detailsJson: JSON.stringify({
        providerType: updated.providerType,
        allowExternalCalls: updated.allowExternalCalls,
        hasApiKey: Boolean(updated.encryptedApiKey),
      }),
      createdAt: new Date().toISOString(),
    });

    return this.toConfigView(updated);
  }

  createConversation(
    input: IpcRequest<typeof IPC_CHANNELS.AI_CREATE_CONVERSATION> = {},
  ): AiConversationSummary {
    const now = new Date().toISOString();
    return this.aiRepository.createConversation({
      id: randomUUID(),
      title: input.title?.trim() || `Planning Session ${this.getToday()}`,
      createdAt: now,
      updatedAt: now,
    });
  }

  private async runLocalAssistant(prompt: string): Promise<AssistantTurnResult> {
    const lower = prompt.toLowerCase();
    const overview = await this.mcpHost.callTool<OverviewSummary>('get_life_overview', {});
    const { goals } = await this.mcpHost.callTool<{ goals: GoalDetail[] }>('get_goals', {});
    const { tasks } = await this.mcpHost.callTool<{ tasks: TaskDetail[] }>('get_tasks', {
      view: 'all',
    });
    const analytics = await this.mcpHost.callTool<AnalyticsReport>('analyze_productivity', {});

    const facts: string[] = [
      `Active life areas: ${overview.counts.activeLifeAreas}; active goals: ${overview.counts.activeGoals} (${overview.counts.delayedGoals} delayed); active projects: ${overview.counts.activeProjects}.`,
      `Open tasks: ${overview.counts.openTasks} (${overview.counts.inboxTasks} in Smart Inbox, ${overview.counts.overdueTasks} overdue).`,
      `Recent 14-day planned vs. actual focus: ${(analytics.summary.totalPlannedMinutes / 60).toFixed(1)}h planned vs. ${(analytics.summary.totalActualFocusMinutes / 60).toFixed(1)}h focused.`,
    ];
    const assumptions: string[] = [];
    const proposedActions: ProposedActionDraft[] = [];
    const sections: string[] = [];

    // 1. Natural-language task capture: "create task: ..." / "add task ..."
    const taskMatch = prompt.match(/(?:create|add)\s+task[:\s]+(.+)/i);
    if (taskMatch?.[1]) {
      const taskTitle = taskMatch[1].trim();
      proposedActions.push({
        toolName: 'create_task',
        summary: `Create task "${taskTitle}" in Smart Inbox`,
        reasoning: 'Detected an explicit request to capture a new task; queued for your approval.',
        payload: {
          title: taskTitle,
          status: 'inbox',
          priority: lower.includes('urgent')
            ? 'urgent'
            : lower.includes('high')
              ? 'high'
              : 'medium',
        },
      });
      assumptions.push(
        'Defaulted destination to Smart Inbox and inferred priority from keywords in your message.',
      );
      sections.push(
        `I prepared a task proposal for **"${taskTitle}"**. Review and approve it below to save it into your database.`,
      );
    }

    // 2. Natural-language habit creation: "create habit: ..."
    const habitMatch = prompt.match(/(?:create|add)\s+habit[:\s]+(.+)/i);
    if (habitMatch?.[1]) {
      const habitName = habitMatch[1].trim();
      proposedActions.push({
        toolName: 'create_habit',
        summary: `Create daily habit "${habitName}"`,
        reasoning: 'Detected a request to track a new repeated habit; queued for your approval.',
        payload: {
          name: habitName,
          recurrenceRule: lower.includes('weekday') ? 'weekdays' : 'daily',
          targetValue: 1,
          unit: 'check',
        },
      });
      assumptions.push('Assumed a daily target of 1 check unless otherwise specified.');
      sections.push(
        `I prepared a habit proposal for **"${habitName}"**. Approve it below to add it to Habits & Routines.`,
      );
    }

    // 3. Weekly/Monthly review draft request ("review draft", "weekly review", "monthly review")
    if (lower.includes('review')) {
      const today = this.getToday();
      const reviewType = lower.includes('annual')
        ? 'annual'
        : lower.includes('quarter')
          ? 'quarterly'
          : lower.includes('month')
            ? 'monthly'
            : 'weekly';
      const spanDays =
        reviewType === 'annual'
          ? -364
          : reviewType === 'quarterly'
            ? -89
            : reviewType === 'monthly'
              ? -29
              : -6;
      const startDate = addDaysToIsoDate(today, spanDays);
      proposedActions.push({
        toolName: 'generate_review_draft',
        summary: `Generate ${reviewType} review draft (${startDate} to ${today})`,
        reasoning:
          'Synthesizes completed tasks, focus sessions, habits, journal notes, and screen time from persisted SQLite data; queued for your approval.',
        payload: {
          reviewType,
          startDate,
          endDate: today,
        },
      });
      sections.push(
        `I prepared a **${reviewType} review draft** covering ${startDate} to ${today}. Approve below to generate and save it under **Journal & Reflection**.`,
      );
    }

    // 4. Weekly planning assistance ("plan", "schedule", "week")
    if (
      (lower.includes('plan') || lower.includes('schedule') || lower.includes('week')) &&
      !lower.includes('review')
    ) {
      const today = this.getToday();
      const proposal: PlannerProposal = this.plannerService.generateProposal({
        startDate: today,
        days: 7,
      });
      facts.push(
        `Planner computed ${proposal.proposedBlocks.length} non-conflicting block(s) (${proposal.totalProposedMinutes}m total) from ${today} to ${proposal.endDate}.`,
      );
      if (proposal.warnings.length > 0) {
        facts.push(...proposal.warnings);
      }

      if (proposal.proposedBlocks.length > 0) {
        proposedActions.push({
          toolName: 'apply_weekly_plan',
          summary: `Apply ${proposal.proposedBlocks.length}-block weekly plan (${proposal.totalProposedMinutes}m)`,
          reasoning:
            'Generated within your configured availability windows while preserving fixed commitments.',
          payload: {
            blocks: proposal.proposedBlocks.map((b) => ({
              taskId: b.taskId,
              title: b.title,
              startAt: b.startAt,
              endAt: b.endAt,
            })),
          },
        });
        assumptions.push(
          'Tasks without an explicit estimated duration were assumed to need 30 minutes.',
        );
        sections.push(
          `I generated a ${proposal.proposedBlocks.length}-block weekly schedule proposal (${proposal.totalProposedMinutes}m). Approve it below to commit those blocks to your Planner.`,
        );
      } else {
        sections.push(
          'No open unscheduled tasks could be placed into your configured availability this week. Add open tasks or adjust availability rules in Planner.',
        );
      }
    }

    // 4. Goals / Priorities / Overdue / Attention / Focus questions
    if (
      lower.includes('goal') ||
      lower.includes('unfinished') ||
      lower.includes('delayed') ||
      lower.includes('area') ||
      lower.includes('attention') ||
      lower.includes('overdue') ||
      lower.includes('compare') ||
      lower.includes('planned') ||
      sections.length === 0
    ) {
      const unfinishedGoals = goals.filter((g) => g.status === 'active');
      const leastAttention = [...analytics.lifeAreaBreakdown].sort(
        (a, b) => a.attentionSharePercent - b.attentionSharePercent,
      )[0];
      const overdueList = tasks.filter((t) => t.isOverdue);

      if (unfinishedGoals.length > 0) {
        facts.push(
          `Active goals: ${unfinishedGoals
            .slice(0, 5)
            .map((g) => `${g.title} (${g.progress}%${g.isDelayed ? ', delayed' : ''})`)
            .join('; ')}.`,
        );
      }
      if (leastAttention) {
        facts.push(
          `Lowest-attention active life area over the past 14 days: ${leastAttention.name} (${leastAttention.attentionSharePercent}% share).`,
        );
      }
      if (overdueList.length > 0) {
        facts.push(
          `Overdue tasks (${overdueList.length}): ${overdueList
            .slice(0, 4)
            .map((t) => `${t.title} (due ${t.dueDate})`)
            .join('; ')}.`,
        );
      }
      if (!analytics.dataQuality.isSufficient) {
        assumptions.push(
          'Activity history is currently limited (< 3 active days or < 5 records); recommendations will sharpen as more sessions and tasks are logged.',
        );
      }

      if (sections.length === 0) {
        sections.push(
          [
            `Here is your current HAYAT snapshot as of ${overview.todayDate}:`,
            `- **Goals & Areas**: ${overview.counts.activeGoals} active goal(s) (${overview.counts.delayedGoals} delayed) across ${overview.counts.activeLifeAreas} life area(s).`,
            `- **Tasks & Execution**: ${overview.counts.openTasks} open task(s) (${overview.counts.overdueTasks} overdue), ${overview.counts.todayFocusMinutes}m focused today.`,
            `- **Planned vs. Actual (14d)**: ${(analytics.summary.totalPlannedMinutes / 60).toFixed(1)}h planned vs. ${(analytics.summary.totalActualFocusMinutes / 60).toFixed(1)}h focused.`,
            leastAttention
              ? `- **Balance Note**: **${leastAttention.name}** currently has the lowest attention share (${leastAttention.attentionSharePercent}%).`
              : '',
            'Tip: You can ask me to `"create task: ..."`, `"create habit: ..."`, or `"generate a realistic plan for next week"`.',
          ]
            .filter(Boolean)
            .join('\n'),
        );
      }
    }

    return {
      content: sections.join('\n\n'),
      facts,
      assumptions,
      proposedActions,
    };
  }

  private async runExternalProvider(
    config: AiProviderConfigRow,
    prompt: string,
  ): Promise<AssistantTurnResult> {
    if (!config.allowExternalCalls) {
      throw new AppError('VALIDATION_ERROR', 'External AI calls are disabled in privacy settings.');
    }
    if (!config.baseUrl) {
      throw new AppError('VALIDATION_ERROR', 'External AI provider URL is not configured.');
    }
    if (!config.encryptedApiKey) {
      throw new AppError('VALIDATION_ERROR', 'External AI API key is not configured.');
    }

    const apiKey = this.secretStore.decrypt(config.encryptedApiKey);
    // Minimum necessary context via MCP read tools (never dumps private journal entries).
    const overview = await this.mcpHost.callTool<OverviewSummary>('get_life_overview', {});
    const analytics = await this.mcpHost.callTool<AnalyticsReport>('analyze_productivity', {});

    const minimalContext = {
      todayDate: overview.todayDate,
      counts: overview.counts,
      lifeAreas: overview.lifeAreas.map((a) => ({
        id: a.id,
        name: a.name,
        activeGoalCount: a.activeGoalCount,
        averageGoalProgress: a.averageGoalProgress,
      })),
      activeGoals: overview.activeGoals.map((g) => ({
        id: g.id,
        title: g.title,
        progress: g.progress,
        isDelayed: g.isDelayed,
      })),
      overdueTasks: overview.overdueTasks.map((t) => ({
        id: t.id,
        title: t.title,
        dueDate: t.dueDate,
        priority: t.priority,
      })),
      analyticsSummary: analytics.summary,
    };

    const endpoint = `${config.baseUrl.replace(/\/+$/, '')}/chat/completions`;
    let response: Response;
    try {
      response = await this.fetchImpl(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: config.model,
          temperature: 0.2,
          messages: [
            {
              role: 'system',
              content:
                'You are HAYAT AI Assistant. Reply ONLY with JSON matching {"answer": string, "facts": string[], "assumptions": string[], "proposedActions": [{"toolName": "create_task"|"create_goal"|"create_habit", "summary": string, "reasoning": string, "payload": object}]}. Never invent user data outside the provided context.',
            },
            {
              role: 'user',
              content: `User request: ${prompt}\n\nAuthorized context:\n${JSON.stringify(minimalContext)}`,
            },
          ],
        }),
      });
    } catch {
      throw new AppError(
        'AI_PROVIDER_UNAVAILABLE',
        'Could not reach the configured AI provider. Your local data remains intact.',
      );
    }

    if (!response.ok) {
      throw new AppError(
        'AI_PROVIDER_UNAVAILABLE',
        `AI provider returned HTTP ${response.status}. Your local data remains intact.`,
      );
    }

    const body = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawContent = body.choices?.[0]?.message?.content;
    if (!rawContent) {
      throw new AppError('AI_PROVIDER_UNAVAILABLE', 'AI provider returned an empty response.');
    }

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(rawContent);
    } catch {
      return {
        content: rawContent,
        facts: ['Response generated by external provider using authorized HAYAT overview context.'],
        assumptions: ['External model did not return structured JSON metadata.'],
        proposedActions: [],
      };
    }

    const validated = ExternalModelOutputSchema.safeParse(parsedJson);
    if (!validated.success) {
      throw new AppError(
        'VALIDATION_ERROR',
        'External AI response did not match the required safety schema.',
      );
    }

    return {
      content: validated.data.answer,
      facts: validated.data.facts,
      assumptions: validated.data.assumptions,
      proposedActions: validated.data.proposedActions,
    };
  }

  async sendMessage(input: IpcRequest<typeof IPC_CHANNELS.AI_SEND_MESSAGE>): Promise<{
    conversation: AiConversationSummary;
    userMessage: AiMessageView;
    assistantMessage: AiMessageView;
    proposedActions: AiActionView[];
  }> {
    const config = this.ensureDefaultConfig();
    const now = new Date().toISOString();

    let conversation = input.conversationId
      ? this.aiRepository.findConversationById(input.conversationId)
      : undefined;
    if (!conversation) {
      conversation = this.aiRepository.createConversation({
        id: randomUUID(),
        title: input.content.trim().slice(0, 60),
        createdAt: now,
        updatedAt: now,
      });
    }

    const userRow = this.aiRepository.createMessage({
      id: randomUUID(),
      conversationId: conversation.id,
      role: 'user',
      content: input.content.trim(),
      factsJson: '[]',
      assumptionsJson: '[]',
      createdAt: now,
    });

    const turn =
      config.providerType === 'openai_compatible'
        ? await this.runExternalProvider(config, input.content.trim())
        : await this.runLocalAssistant(input.content.trim());

    const assistantTime = new Date().toISOString();
    const assistantRow = this.aiRepository.createMessage({
      id: randomUUID(),
      conversationId: conversation.id,
      role: 'assistant',
      content: turn.content,
      factsJson: JSON.stringify(turn.facts),
      assumptionsJson: JSON.stringify(turn.assumptions),
      createdAt: assistantTime,
    });

    const createdActions: AiActionView[] = [];
    for (const draft of turn.proposedActions) {
      const schema = MCP_ACTION_PAYLOAD_SCHEMAS[draft.toolName];
      const parsedPayload = schema.safeParse(draft.payload);
      if (!parsedPayload.success) {
        continue;
      }
      const actionRow = this.aiRepository.createAction({
        id: randomUUID(),
        conversationId: conversation.id,
        messageId: assistantRow.id,
        toolName: draft.toolName,
        permissionTier: getMcpToolTier(draft.toolName) ?? 'reversible_write',
        summary: draft.summary,
        reasoning: draft.reasoning,
        payloadJson: JSON.stringify(parsedPayload.data),
        approvalStatus: 'pending',
        executionStatus: 'pending',
        resultJson: null,
        errorMessage: null,
        createdAt: assistantTime,
        resolvedAt: null,
      });
      createdActions.push(mapActionRowToView(actionRow));
    }

    this.aiRepository.touchConversation(conversation.id, assistantTime);
    const updatedConversation =
      this.aiRepository.findConversationById(conversation.id) ?? conversation;

    return {
      conversation: updatedConversation,
      userMessage: mapMessageRowToView(userRow),
      assistantMessage: mapMessageRowToView(assistantRow),
      proposedActions: createdActions,
    };
  }

  async approveAction(actionId: string, approve: boolean): Promise<AiActionView> {
    if (approve !== true) {
      throw new AppError(
        'CONFIRMATION_REQUIRED',
        'Executing an AI-proposed action requires explicit confirmation.',
      );
    }
    const action = this.aiRepository.findActionById(actionId);
    if (!action) {
      throw new AppError('NOT_FOUND', 'AI action proposal not found.');
    }
    if (action.approvalStatus !== 'pending') {
      throw new AppError('VALIDATION_ERROR', 'This AI action has already been resolved.');
    }

    const schema = MCP_ACTION_PAYLOAD_SCHEMAS[action.toolName as McpActionToolName];
    if (!schema) {
      throw new AppError('VALIDATION_ERROR', `Unsupported MCP action tool '${action.toolName}'.`);
    }

    const payloadRaw = safeJsonParseRecord(action.payloadJson);
    const parsedPayload = schema.safeParse(payloadRaw);
    if (!parsedPayload.success) {
      throw new AppError('VALIDATION_ERROR', 'Stored action payload failed validation.');
    }

    const now = new Date().toISOString();
    try {
      const result = await this.mcpHost.callTool<Record<string, unknown>>(
        action.toolName,
        parsedPayload.data as Record<string, unknown>,
      );

      const updated = this.aiRepository.updateAction(action.id, {
        approvalStatus: 'approved',
        executionStatus: 'executed',
        resultJson: JSON.stringify(result),
        errorMessage: null,
        resolvedAt: now,
      });

      this.aiRepository.addAuditLog({
        id: randomUUID(),
        actor: 'mcp_tool',
        action: `mcp.${action.toolName}.executed`,
        entityType: 'ai_action',
        entityId: action.id,
        detailsJson: JSON.stringify({
          summary: action.summary,
          toolName: action.toolName,
        }),
        createdAt: now,
      });

      if (!updated) {
        throw new AppError('NOT_FOUND', 'AI action proposal not found.');
      }
      return mapActionRowToView(updated);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'MCP execution failed.';
      this.aiRepository.updateAction(action.id, {
        approvalStatus: 'approved',
        executionStatus: 'failed',
        errorMessage: message,
        resolvedAt: now,
      });
      this.aiRepository.addAuditLog({
        id: randomUUID(),
        actor: 'mcp_tool',
        action: `mcp.${action.toolName}.failed`,
        entityType: 'ai_action',
        entityId: action.id,
        detailsJson: JSON.stringify({ error: message }),
        createdAt: now,
      });
      throw new AppError('VALIDATION_ERROR', message);
    }
  }

  rejectAction(actionId: string): AiActionView {
    const action = this.aiRepository.findActionById(actionId);
    if (!action) {
      throw new AppError('NOT_FOUND', 'AI action proposal not found.');
    }
    if (action.approvalStatus !== 'pending') {
      throw new AppError('VALIDATION_ERROR', 'This AI action has already been resolved.');
    }

    const now = new Date().toISOString();
    const updated = this.aiRepository.updateAction(action.id, {
      approvalStatus: 'rejected',
      executionStatus: 'cancelled',
      resolvedAt: now,
    });

    this.aiRepository.addAuditLog({
      id: randomUUID(),
      actor: 'user',
      action: `mcp.${action.toolName}.rejected`,
      entityType: 'ai_action',
      entityId: action.id,
      detailsJson: JSON.stringify({ summary: action.summary }),
      createdAt: now,
    });

    if (!updated) {
      throw new AppError('NOT_FOUND', 'AI action proposal not found.');
    }
    return mapActionRowToView(updated);
  }
}
