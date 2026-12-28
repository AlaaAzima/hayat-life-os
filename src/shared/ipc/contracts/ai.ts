import { z } from 'zod';
import { IdSchema } from './life';

export const AiProviderTypeSchema = z.enum(['local_assistant', 'openai_compatible']);
export type AiProviderType = z.infer<typeof AiProviderTypeSchema>;

export const AiPermissionTierSchema = z.enum(['read', 'reversible_write', 'destructive']);
export type AiPermissionTier = z.infer<typeof AiPermissionTierSchema>;

export const AiApprovalStatusSchema = z.enum(['pending', 'approved', 'rejected']);
export type AiApprovalStatus = z.infer<typeof AiApprovalStatusSchema>;

export const AiExecutionStatusSchema = z.enum(['pending', 'executed', 'failed', 'cancelled']);
export type AiExecutionStatus = z.infer<typeof AiExecutionStatusSchema>;

export const AiProviderConfigViewSchema = z.object({
  id: IdSchema,
  providerType: AiProviderTypeSchema,
  displayName: z.string(),
  baseUrl: z.string().nullable(),
  model: z.string(),
  hasApiKey: z.boolean(),
  encryptionAvailable: z.boolean(),
  allowExternalCalls: z.boolean(),
  updatedAt: z.string(),
});
export type AiProviderConfigView = z.infer<typeof AiProviderConfigViewSchema>;

export const AiToolInfoSchema = z.object({
  name: z.string(),
  description: z.string(),
  permissionTier: AiPermissionTierSchema,
});
export type AiToolInfo = z.infer<typeof AiToolInfoSchema>;

export const AiMessageViewSchema = z.object({
  id: IdSchema,
  conversationId: IdSchema,
  role: z.enum(['user', 'assistant', 'system']),
  content: z.string(),
  facts: z.array(z.string()),
  assumptions: z.array(z.string()),
  createdAt: z.string(),
});
export type AiMessageView = z.infer<typeof AiMessageViewSchema>;

export const AiActionViewSchema = z.object({
  id: IdSchema,
  conversationId: IdSchema,
  messageId: IdSchema.nullable(),
  toolName: z.string(),
  permissionTier: AiPermissionTierSchema,
  summary: z.string(),
  reasoning: z.string(),
  payload: z.record(z.string(), z.unknown()),
  approvalStatus: AiApprovalStatusSchema,
  executionStatus: AiExecutionStatusSchema,
  result: z.record(z.string(), z.unknown()).nullable(),
  errorMessage: z.string().nullable(),
  createdAt: z.string(),
  resolvedAt: z.string().nullable(),
});
export type AiActionView = z.infer<typeof AiActionViewSchema>;

export const AiConversationSummarySchema = z.object({
  id: IdSchema,
  title: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type AiConversationSummary = z.infer<typeof AiConversationSummarySchema>;

export const AuditLogEntrySchema = z.object({
  id: IdSchema,
  actor: z.enum(['user', 'ai_assistant', 'mcp_tool']),
  action: z.string(),
  entityType: z.string(),
  entityId: z.string().nullable(),
  details: z.record(z.string(), z.unknown()),
  createdAt: z.string(),
});
export type AuditLogEntry = z.infer<typeof AuditLogEntrySchema>;

export const AiGetStateRequestSchema = z
  .object({
    conversationId: IdSchema.optional(),
  })
  .strict();

export const AiGetStateResponseSchema = z.object({
  config: AiProviderConfigViewSchema,
  mcpTools: z.array(AiToolInfoSchema),
  conversations: z.array(AiConversationSummarySchema),
  activeConversationId: IdSchema.nullable(),
  messages: z.array(AiMessageViewSchema),
  actions: z.array(AiActionViewSchema),
  auditLogs: z.array(AuditLogEntrySchema),
});
export type AiStateResponse = z.infer<typeof AiGetStateResponseSchema>;

export const AiUpdateConfigRequestSchema = z
  .object({
    providerType: AiProviderTypeSchema,
    displayName: z.string().trim().min(1).max(80).optional(),
    baseUrl: z.string().trim().max(300).nullable().optional(),
    model: z.string().trim().min(1).max(120).optional(),
    apiKey: z.string().trim().max(500).optional(),
    clearApiKey: z.boolean().optional(),
    allowExternalCalls: z.boolean(),
  })
  .strict();

export const AiCreateConversationRequestSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
  })
  .strict();

export const AiSendMessageRequestSchema = z
  .object({
    conversationId: IdSchema.optional(),
    content: z.string().trim().min(1).max(4000),
  })
  .strict();

export const AiSendMessageResponseSchema = z.object({
  conversation: AiConversationSummarySchema,
  userMessage: AiMessageViewSchema,
  assistantMessage: AiMessageViewSchema,
  proposedActions: z.array(AiActionViewSchema),
});

export const AiApproveActionRequestSchema = z
  .object({
    actionId: IdSchema,
    approve: z.literal(true),
  })
  .strict();

export const AiRejectActionRequestSchema = z
  .object({
    actionId: IdSchema,
  })
  .strict();
