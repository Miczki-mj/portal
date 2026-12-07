CREATE TABLE `source_fetches` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`source_id` integer NOT NULL,
	`status` text NOT NULL,
	`items_found` integer DEFAULT 0 NOT NULL,
	`new_items` integer DEFAULT 0 NOT NULL,
	`error_message` text,
	`started_at` text DEFAULT (current_timestamp) NOT NULL,
	`duration_ms` integer,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `source_fetches_source_idx` ON `source_fetches` (`source_id`,`started_at`);--> statement-breakpoint
CREATE TABLE `source_items` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`source_id` integer NOT NULL,
	`external_id` text NOT NULL,
	`title` text NOT NULL,
	`link` text,
	`summary` text,
	`content_hash` text NOT NULL,
	`published_at` text,
	`fetched_at` text DEFAULT (current_timestamp) NOT NULL,
	`processed_at` text,
	FOREIGN KEY (`source_id`) REFERENCES `sources`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `source_items_unique_idx` ON `source_items` (`source_id`,`external_id`);--> statement-breakpoint
CREATE INDEX `source_items_hash_idx` ON `source_items` (`content_hash`);--> statement-breakpoint
CREATE TABLE `sources` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`url` text NOT NULL,
	`type` text NOT NULL,
	`status` text DEFAULT 'oczekuje_na_akceptacje' NOT NULL,
	`description` text,
	`last_fetched_at` text,
	`last_success_at` text,
	`consecutive_errors` integer DEFAULT 0 NOT NULL,
	`is_test_data` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (current_timestamp) NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `sources_url_unique` ON `sources` (`url`);