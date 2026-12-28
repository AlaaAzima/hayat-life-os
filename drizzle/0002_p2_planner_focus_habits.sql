CREATE TABLE `availability_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`weekday` integer NOT NULL,
	`start_time` text NOT NULL,
	`end_time` text NOT NULL,
	`available` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `availability_rules_weekday_idx` ON `availability_rules` (`weekday`);--> statement-breakpoint
CREATE TABLE `calendar_events` (
	`id` text PRIMARY KEY NOT NULL,
	`title` text NOT NULL,
	`start_at` text NOT NULL,
	`end_at` text NOT NULL,
	`is_fixed` integer DEFAULT true NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `calendar_events_start_idx` ON `calendar_events` (`start_at`);--> statement-breakpoint
CREATE TABLE `daily_plans` (
	`id` text PRIMARY KEY NOT NULL,
	`plan_date` text NOT NULL,
	`status` text DEFAULT 'approved' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `daily_plans_plan_date_unique` ON `daily_plans` (`plan_date`);--> statement-breakpoint
CREATE INDEX `daily_plans_date_idx` ON `daily_plans` (`plan_date`);--> statement-breakpoint
CREATE TABLE `time_blocks` (
	`id` text PRIMARY KEY NOT NULL,
	`task_id` text,
	`plan_id` text,
	`title` text NOT NULL,
	`start_at` text NOT NULL,
	`end_at` text NOT NULL,
	`is_fixed` integer DEFAULT false NOT NULL,
	`status` text DEFAULT 'planned' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`plan_id`) REFERENCES `daily_plans`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `time_blocks_start_idx` ON `time_blocks` (`start_at`);--> statement-breakpoint
CREATE INDEX `time_blocks_task_idx` ON `time_blocks` (`task_id`);--> statement-breakpoint
CREATE INDEX `time_blocks_plan_idx` ON `time_blocks` (`plan_id`);--> statement-breakpoint
CREATE TABLE `focus_interruptions` (
	`id` text PRIMARY KEY NOT NULL,
	`session_id` text NOT NULL,
	`kind` text DEFAULT 'interruption' NOT NULL,
	`reason` text NOT NULL,
	`occurred_at` text NOT NULL,
	FOREIGN KEY (`session_id`) REFERENCES `focus_sessions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `focus_interruptions_session_idx` ON `focus_interruptions` (`session_id`);--> statement-breakpoint
CREATE TABLE `focus_sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`task_id` text,
	`title` text DEFAULT 'Focus Session' NOT NULL,
	`target_minutes` integer DEFAULT 25 NOT NULL,
	`started_at` text NOT NULL,
	`last_resumed_at` text,
	`paused_at` text,
	`ended_at` text,
	`accumulated_seconds` integer DEFAULT 0 NOT NULL,
	`duration_minutes` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`task_id`) REFERENCES `tasks`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `focus_sessions_status_idx` ON `focus_sessions` (`status`);--> statement-breakpoint
CREATE INDEX `focus_sessions_task_idx` ON `focus_sessions` (`task_id`);--> statement-breakpoint
CREATE INDEX `focus_sessions_started_idx` ON `focus_sessions` (`started_at`);--> statement-breakpoint
CREATE TABLE `habit_logs` (
	`id` text PRIMARY KEY NOT NULL,
	`habit_id` text NOT NULL,
	`log_date` text NOT NULL,
	`completed` integer DEFAULT true NOT NULL,
	`value` real DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `habit_logs_habit_date_uidx` ON `habit_logs` (`habit_id`,`log_date`);--> statement-breakpoint
CREATE INDEX `habit_logs_date_idx` ON `habit_logs` (`log_date`);--> statement-breakpoint
CREATE TABLE `habits` (
	`id` text PRIMARY KEY NOT NULL,
	`life_area_id` text,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`recurrence_rule` text DEFAULT 'daily' NOT NULL,
	`recurrence_days` text DEFAULT '[0,1,2,3,4,5,6]' NOT NULL,
	`target_value` real DEFAULT 1 NOT NULL,
	`unit` text DEFAULT 'check' NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`life_area_id`) REFERENCES `life_areas`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `habits_status_idx` ON `habits` (`status`);--> statement-breakpoint
CREATE INDEX `habits_life_area_idx` ON `habits` (`life_area_id`);--> statement-breakpoint
CREATE TABLE `routine_items` (
	`id` text PRIMARY KEY NOT NULL,
	`routine_id` text NOT NULL,
	`habit_id` text NOT NULL,
	`position` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`routine_id`) REFERENCES `routines`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`habit_id`) REFERENCES `habits`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `routine_items_routine_habit_uidx` ON `routine_items` (`routine_id`,`habit_id`);--> statement-breakpoint
CREATE INDEX `routine_items_routine_idx` ON `routine_items` (`routine_id`);--> statement-breakpoint
CREATE TABLE `routines` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`routine_type` text DEFAULT 'morning' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
