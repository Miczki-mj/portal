CREATE TABLE `facebook_posts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`article_id` integer NOT NULL,
	`post_text` text NOT NULL,
	`status` text DEFAULT 'do_opublikowania' NOT NULL,
	`is_automatic` integer DEFAULT false NOT NULL,
	`error_message` text,
	`published_at` text,
	`created_at` text DEFAULT (current_timestamp) NOT NULL,
	FOREIGN KEY (`article_id`) REFERENCES `articles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `facebook_posts_article_idx` ON `facebook_posts` (`article_id`);--> statement-breakpoint
CREATE INDEX `facebook_posts_status_idx` ON `facebook_posts` (`status`);--> statement-breakpoint
CREATE TABLE `notifications` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`type` text NOT NULL,
	`title` text NOT NULL,
	`message` text NOT NULL,
	`link` text,
	`is_read` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT (current_timestamp) NOT NULL
);
--> statement-breakpoint
CREATE INDEX `notifications_read_created_idx` ON `notifications` (`is_read`,`created_at`);