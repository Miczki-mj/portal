CREATE TABLE `media` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`filename` text NOT NULL,
	`original_path` text NOT NULL,
	`webp_paths` text NOT NULL,
	`width` integer NOT NULL,
	`height` integer NOT NULL,
	`file_size_bytes` integer NOT NULL,
	`caption` text,
	`alt_text` text NOT NULL,
	`is_test_data` integer DEFAULT false NOT NULL,
	`uploaded_by_user_id` integer,
	`created_at` text DEFAULT (current_timestamp) NOT NULL,
	FOREIGN KEY (`uploaded_by_user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `media_created_idx` ON `media` (`created_at`);--> statement-breakpoint
CREATE TABLE `media_licenses` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`media_id` integer NOT NULL,
	`source` text NOT NULL,
	`author` text NOT NULL,
	`license_basis` text NOT NULL,
	`license_note` text,
	`acquired_at` text NOT NULL,
	FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_licenses_media_id_unique` ON `media_licenses` (`media_id`);--> statement-breakpoint
CREATE INDEX `media_licenses_media_idx` ON `media_licenses` (`media_id`);--> statement-breakpoint
CREATE TABLE `media_tags` (
	`media_id` integer NOT NULL,
	`tag_id` integer NOT NULL,
	FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tag_id`) REFERENCES `tags`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `media_tags_unique_idx` ON `media_tags` (`media_id`,`tag_id`);--> statement-breakpoint
CREATE TABLE `media_usages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`media_id` integer NOT NULL,
	`article_id` integer NOT NULL,
	`attached_at` text DEFAULT (current_timestamp) NOT NULL,
	`detached_at` text,
	FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`article_id`) REFERENCES `articles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `media_usages_media_idx` ON `media_usages` (`media_id`);--> statement-breakpoint
CREATE INDEX `media_usages_article_idx` ON `media_usages` (`article_id`);--> statement-breakpoint
ALTER TABLE `articles` ADD `featured_media_id` integer REFERENCES media(id);--> statement-breakpoint
ALTER TABLE `articles` ADD `video_embed_url` text;