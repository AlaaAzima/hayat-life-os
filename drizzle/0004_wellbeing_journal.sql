CREATE TABLE `app_categories` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`classification` text DEFAULT 'neutral' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `app_categories_name_uidx` ON `app_categories` (`name`);--> statement-breakpoint
CREATE TABLE `distraction_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`trigger` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`application_name` text DEFAULT '' NOT NULL,
	`duration_minutes` integer DEFAULT 0 NOT NULL,
	`log_date` text NOT NULL,
	`occurred_at` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `distraction_logs_date_idx` ON `distraction_logs` (`log_date`);--> statement-breakpoint
CREATE TABLE `phone_free_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`started_at` text NOT NULL,
	`ended_at` text,
	`planned_minutes` integer DEFAULT 60 NOT NULL,
	`actual_minutes` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `phone_free_sessions_status_idx` ON `phone_free_sessions` (`status`);--> statement-breakpoint
CREATE TABLE `reduction_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`category_id` text,
	`baseline_minutes` integer NOT NULL,
	`target_minutes` integer NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `app_categories`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `reduction_plans_status_idx` ON `reduction_plans` (`status`);--> statement-breakpoint
CREATE TABLE `screen_time_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`application_name` text NOT NULL,
	`category_id` text,
	`duration_minutes` integer NOT NULL,
	`source` text DEFAULT 'manual' NOT NULL,
	`measurement_kind` text DEFAULT 'recorded' NOT NULL,
	`log_date` text NOT NULL,
	`recorded_at` text NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `app_categories`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `screen_time_logs_date_idx` ON `screen_time_logs` (`log_date`);--> statement-breakpoint
CREATE INDEX `screen_time_logs_category_idx` ON `screen_time_logs` (`category_id`);--> statement-breakpoint
CREATE INDEX `screen_time_logs_source_idx` ON `screen_time_logs` (`source`);--> statement-breakpoint
CREATE TABLE `usage_limits` (
	`id` text PRIMARY KEY NOT NULL,
	`category_id` text,
	`daily_limit_minutes` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`category_id`) REFERENCES `app_categories`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `usage_limits_category_uidx` ON `usage_limits` (`category_id`);--> statement-breakpoint
CREATE TABLE `gratitude_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`entry_date` text NOT NULL,
	`content` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `gratitude_entries_date_idx` ON `gratitude_entries` (`entry_date`);--> statement-breakpoint
CREATE TABLE `journal_entries` (
	`id` text PRIMARY KEY NOT NULL,
	`entry_date` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`content` text NOT NULL,
	`mood` text,
	`energy_level` integer,
	`daily_reflection` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `journal_entries_date_idx` ON `journal_entries` (`entry_date`);--> statement-breakpoint
CREATE TABLE `personal_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`life_area_id` text,
	`pinned` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`life_area_id`) REFERENCES `life_areas`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `personal_notes_pinned_idx` ON `personal_notes` (`pinned`);--> statement-breakpoint
CREATE INDEX `personal_notes_life_area_idx` ON `personal_notes` (`life_area_id`);--> statement-breakpoint
CREATE TABLE `reflection_reviews` (
	`id` text PRIMARY KEY NOT NULL,
	`review_type` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`summary` text NOT NULL,
	`wins` text DEFAULT '' NOT NULL,
	`challenges` text DEFAULT '' NOT NULL,
	`next_focus` text DEFAULT '' NOT NULL,
	`is_ai_generated` integer DEFAULT false NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `reflection_reviews_type_idx` ON `reflection_reviews` (`review_type`);