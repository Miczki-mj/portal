CREATE TABLE `alerts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`level` text NOT NULL,
	`source` text NOT NULL,
	`status` text DEFAULT 'aktywny' NOT NULL,
	`source_id` integer,
	`published_at` text DEFAULT (current_timestamp) NOT NULL,
	`expires_at` text NOT NULL,
	`revoked_at` text,
	`is_test_data` integer DEFAULT false NOT NULL,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `alerts_status_expires_idx` ON `alerts` (`status`,`expires_at`);--> statement-breakpoint
CREATE TABLE `classifieds` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`category` text NOT NULL,
	`contact_info` text NOT NULL,
	`status` text DEFAULT 'oczekuje' NOT NULL,
	`rejection_reason` text,
	`is_test_data` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (current_timestamp) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `classifieds_status_idx` ON `classifieds` (`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`starts_at` text NOT NULL,
	`ends_at` text,
	`location` text NOT NULL,
	`organizer` text,
	`source_url` text,
	`source_id` integer,
	`status` text DEFAULT 'oczekuje' NOT NULL,
	`is_test_data` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (current_timestamp) NOT NULL,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `events_status_starts_idx` ON `events` (`status`,`starts_at`);--> statement-breakpoint
CREATE TABLE `weather_snapshots` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`provider_name` text NOT NULL,
	`current_json` text NOT NULL,
	`forecast_json` text NOT NULL,
	`warnings_json` text,
	`fetched_at` text DEFAULT (current_timestamp) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `weather_snapshots_fetched_idx` ON `weather_snapshots` (`fetched_at`);--> statement-breakpoint
ALTER TABLE `sources` ADD `auto_approve_events` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `sources` ADD `is_crisis_source` integer DEFAULT false NOT NULL;