CREATE TABLE `ai_actions` (
	`id` text PRIMARY KEY NOT NULL,
	`conversation_id` text NOT NULL,
	`message_id` text,
	`tool_name` text NOT NULL,
	`permission_tier` text DEFAULT 'reversible_write' NOT NULL,
	`summary` text NOT NULL,
	`reasoning` text NOT NULL,
	`payload_json` text NOT NULL,
	`approval_status` text DEFAULT 'pending' NOT NULL,
	`execution_status` text DEFAULT 'pending' NOT NULL,
	`result_json` text,
	`error_message` text,
	`created_at` text NOT NULL,
	`resolved_at` text,
	FOREIGN KEY (`conversation_id`) REFERENCES `ai_conversations`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`message_id`) REFERENCES `ai_messages`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `ai_actions_conversation_idx` ON `ai_actions` (`conversation_id`);--> statement-breakpoint
CREATE INDEX `ai_actions_status_idx` ON `ai_actions` (`approval_status`);--> statement-breakpoint
CREATE TABLE `ai_conversations` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `ai_conversations_updated_idx` ON `ai_conversations` (`updated_at`);--> statement-breakpoint
CREATE TABLE `ai_messages` (
	`id` text PRIMARY KEY NOT NULL,
	`conversation_id` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`facts_json` text DEFAULT '[]' NOT NULL,
	`assumptions_json` text DEFAULT '[]' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `ai_conversations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ai_messages_conversation_idx` ON `ai_messages` (`conversation_id`);--> statement-breakpoint
CREATE TABLE `ai_provider_configs` (
	`id` text PRIMARY KEY NOT NULL,
	`provider_type` text DEFAULT 'local_assistant' NOT NULL,
	`display_name` text NOT NULL,
	`base_url` text,
	`model` text DEFAULT 'hayat-local-v1' NOT NULL,
	`encrypted_api_key` text,
	`allow_external_calls` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `audit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`actor` text NOT NULL,
	`action` text NOT NULL,
	`entity_type` text NOT NULL,
	`entity_id` text,
	`details_json` text DEFAULT '{}' NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `audit_logs_created_idx` ON `audit_logs` (`created_at`);