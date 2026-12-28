import { desc, eq } from 'drizzle-orm';
import type {
  AiActionView,
  AiApprovalStatus,
  AiConversationSummary,
  AiExecutionStatus,
  AiPermissionTier,
  AiProviderType,
} from '@shared/ipc/contracts';
import type { DatabaseHandle } from '../db/connection';
import { mapDbError } from '../db/errors';
import {
  aiActions,
  aiConversations,
  aiMessages,
  aiProviderConfigs,
  auditLogs,
} from '../schema/index';
import { withTransaction } from './base';

export interface AiProviderConfigRow {
  readonly id: string;
  readonly providerType: AiProviderType;
  readonly displayName: string;
  readonly baseUrl: string | null;
  readonly model: string;
  readonly encryptedApiKey: string | null;
  readonly allowExternalCalls: boolean;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface AiMessageRow {
  readonly id: string;
  readonly conversationId: string;
  readonly role: 'user' | 'assistant' | 'system';
  readonly content: string;
  readonly factsJson: string;
  readonly assumptionsJson: string;
  readonly createdAt: string;
}

export interface AiActionRow {
  readonly id: string;
  readonly conversationId: string;
  readonly messageId: string | null;
  readonly toolName: string;
  readonly permissionTier: AiPermissionTier;
  readonly summary: string;
  readonly reasoning: string;
  readonly payloadJson: string;
  readonly approvalStatus: AiApprovalStatus;
  readonly executionStatus: AiExecutionStatus;
  readonly resultJson: string | null;
  readonly errorMessage: string | null;
  readonly createdAt: string;
  readonly resolvedAt: string | null;
}

export interface AuditLogRow {
  readonly id: string;
  readonly actor: 'user' | 'ai_assistant' | 'mcp_tool';
  readonly action: string;
  readonly entityType: string;
  readonly entityId: string | null;
  readonly detailsJson: string;
  readonly createdAt: string;
}

export class AiRepository {
  constructor(private readonly handle: DatabaseHandle) {}

  getDefaultConfig(): AiProviderConfigRow | undefined {
    try {
      return this.handle.db
        .select()
        .from(aiProviderConfigs)
        .where(eq(aiProviderConfigs.id, 'default'))
        .get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  upsertDefaultConfig(record: AiProviderConfigRow): AiProviderConfigRow {
    try {
      return withTransaction(this.handle, () => {
        const existing = this.handle.db
          .select()
          .from(aiProviderConfigs)
          .where(eq(aiProviderConfigs.id, record.id))
          .get();
        if (existing) {
          this.handle.db
            .update(aiProviderConfigs)
            .set({
              providerType: record.providerType,
              displayName: record.displayName,
              baseUrl: record.baseUrl,
              model: record.model,
              encryptedApiKey: record.encryptedApiKey,
              allowExternalCalls: record.allowExternalCalls,
              updatedAt: record.updatedAt,
            })
            .where(eq(aiProviderConfigs.id, record.id))
            .run();
          return (
            this.handle.db
              .select()
              .from(aiProviderConfigs)
              .where(eq(aiProviderConfigs.id, record.id))
              .get() ?? record
          );
        }
        this.handle.db.insert(aiProviderConfigs).values(record).run();
        return record;
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listConversations(): AiConversationSummary[] {
    try {
      return this.handle.db
        .select()
        .from(aiConversations)
        .orderBy(desc(aiConversations.updatedAt))
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findConversationById(id: string): AiConversationSummary | undefined {
    try {
      return this.handle.db.select().from(aiConversations).where(eq(aiConversations.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createConversation(record: AiConversationSummary): AiConversationSummary {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(aiConversations).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  touchConversation(id: string, updatedAt: string): void {
    try {
      withTransaction(this.handle, () => {
        this.handle.db
          .update(aiConversations)
          .set({ updatedAt })
          .where(eq(aiConversations.id, id))
          .run();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listMessages(conversationId: string): AiMessageRow[] {
    try {
      return this.handle.db
        .select()
        .from(aiMessages)
        .where(eq(aiMessages.conversationId, conversationId))
        .orderBy(aiMessages.createdAt)
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createMessage(record: AiMessageRow): AiMessageRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(aiMessages).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listActions(conversationId?: string): AiActionRow[] {
    try {
      const query = this.handle.db.select().from(aiActions).orderBy(desc(aiActions.createdAt));
      return conversationId
        ? query.where(eq(aiActions.conversationId, conversationId)).all()
        : query.all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  findActionById(id: string): AiActionRow | undefined {
    try {
      return this.handle.db.select().from(aiActions).where(eq(aiActions.id, id)).get();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  createAction(record: AiActionRow): AiActionRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(aiActions).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }

  updateAction(
    id: string,
    patch: {
      readonly approvalStatus?: AiApprovalStatus;
      readonly executionStatus?: AiExecutionStatus;
      readonly resultJson?: string | null;
      readonly errorMessage?: string | null;
      readonly resolvedAt?: string | null;
    },
  ): AiActionRow | undefined {
    try {
      return withTransaction(this.handle, () => {
        this.handle.db.update(aiActions).set(patch).where(eq(aiActions.id, id)).run();
        return this.handle.db.select().from(aiActions).where(eq(aiActions.id, id)).get();
      });
    } catch (error) {
      throw mapDbError(error);
    }
  }

  listAuditLogs(limit = 100): AuditLogRow[] {
    try {
      return this.handle.db
        .select()
        .from(auditLogs)
        .orderBy(desc(auditLogs.createdAt))
        .limit(limit)
        .all();
    } catch (error) {
      throw mapDbError(error);
    }
  }

  addAuditLog(record: AuditLogRow): AuditLogRow {
    try {
      withTransaction(this.handle, () => {
        this.handle.db.insert(auditLogs).values(record).run();
      });
      return record;
    } catch (error) {
      throw mapDbError(error);
    }
  }
}

export function safeJsonParseRecord(raw: string | null): Record<string, unknown> {
  if (!raw) {
    return {};
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export function safeJsonParseStringArray(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
  } catch {
    return [];
  }
}

export function mapActionRowToView(row: AiActionRow): AiActionView {
  return {
    id: row.id,
    conversationId: row.conversationId,
    messageId: row.messageId,
    toolName: row.toolName,
    permissionTier: row.permissionTier,
    summary: row.summary,
    reasoning: row.reasoning,
    payload: safeJsonParseRecord(row.payloadJson),
    approvalStatus: row.approvalStatus,
    executionStatus: row.executionStatus,
    result: row.resultJson ? safeJsonParseRecord(row.resultJson) : null,
    errorMessage: row.errorMessage,
    createdAt: row.createdAt,
    resolvedAt: row.resolvedAt,
  };
}
