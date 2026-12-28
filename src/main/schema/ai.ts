import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

export const aiProviderConfigs = sqliteTable('ai_provider_configs', {
  id: text('id').primaryKey(),
  providerType: text('provider_type', { enum: ['local_assistant', 'openai_compatible'] })
    .notNull()
    .default('local_assistant'),
  displayName: text('display_name').notNull(),
  baseUrl: text('base_url'),
  model: text('model').notNull().default('hayat-local-v1'),
  encryptedApiKey: text('encrypted_api_key'),
  allowExternalCalls: integer('allow_external_calls', { mode: 'boolean' }).notNull().default(false),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
});

export const aiConversations = sqliteTable(
  'ai_conversations',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (table) => [index('ai_conversations_updated_idx').on(table.updatedAt)],
);

export const aiMessages = sqliteTable(
  'ai_messages',
  {
    id: text('id').primaryKey(),
    conversationId: text('conversation_id')
      .notNull()
      .references(() => aiConversations.id, { onDelete: 'cascade' }),
    role: text('role', { enum: ['user', 'assistant', 'system'] }).notNull(),
    content: text('content').notNull(),
    factsJson: text('facts_json').notNull().default('[]'),
    assumptionsJson: text('assumptions_json').notNull().default('[]'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('ai_messages_conversation_idx').on(table.conversationId)],
);

export const aiActions = sqliteTable(
  'ai_actions',
  {
    id: text('id').primaryKey(),
    conversationId: text('conversation_id')
      .notNull()
      .references(() => aiConversations.id, { onDelete: 'cascade' }),
    messageId: text('message_id').references(() => aiMessages.id, { onDelete: 'set null' }),
    toolName: text('tool_name').notNull(),
    permissionTier: text('permission_tier', {
      enum: ['read', 'reversible_write', 'destructive'],
    })
      .notNull()
      .default('reversible_write'),
    summary: text('summary').notNull(),
    reasoning: text('reasoning').notNull(),
    payloadJson: text('payload_json').notNull(),
    approvalStatus: text('approval_status', { enum: ['pending', 'approved', 'rejected'] })
      .notNull()
      .default('pending'),
    executionStatus: text('execution_status', {
      enum: ['pending', 'executed', 'failed', 'cancelled'],
    })
      .notNull()
      .default('pending'),
    resultJson: text('result_json'),
    errorMessage: text('error_message'),
    createdAt: text('created_at').notNull(),
    resolvedAt: text('resolved_at'),
  },
  (table) => [
    index('ai_actions_conversation_idx').on(table.conversationId),
    index('ai_actions_status_idx').on(table.approvalStatus),
  ],
);

export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: text('id').primaryKey(),
    actor: text('actor', { enum: ['user', 'ai_assistant', 'mcp_tool'] }).notNull(),
    action: text('action').notNull(),
    entityType: text('entity_type').notNull(),
    entityId: text('entity_id'),
    detailsJson: text('details_json').notNull().default('{}'),
    createdAt: text('created_at').notNull(),
  },
  (table) => [index('audit_logs_created_idx').on(table.createdAt)],
);
