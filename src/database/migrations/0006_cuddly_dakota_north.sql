CREATE TABLE `ad_clicks` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ad_id` integer NOT NULL,
	`occurred_at` text DEFAULT (current_timestamp) NOT NULL,
	FOREIGN KEY (`ad_id`) REFERENCES `ads`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ad_clicks_ad_idx` ON `ad_clicks` (`ad_id`,`occurred_at`);--> statement-breakpoint
CREATE TABLE `ad_impressions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`ad_id` integer NOT NULL,
	`occurred_at` text DEFAULT (current_timestamp) NOT NULL,
	FOREIGN KEY (`ad_id`) REFERENCES `ads`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `ad_impressions_ad_idx` ON `ad_impressions` (`ad_id`,`occurred_at`);--> statement-breakpoint
CREATE TABLE `ads` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`campaign_id` integer NOT NULL,
	`placement` text NOT NULL,
	`media_id` integer,
	`target_url` text NOT NULL,
	`alt_text` text NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`created_at` text DEFAULT (current_timestamp) NOT NULL,
	FOREIGN KEY (`campaign_id`) REFERENCES `campaigns`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`media_id`) REFERENCES `media`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `ads_campaign_idx` ON `ads` (`campaign_id`);--> statement-breakpoint
CREATE INDEX `ads_placement_active_idx` ON `ads` (`placement`,`is_active`);--> statement-breakpoint
CREATE TABLE `advertisers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`contact_email` text,
	`contact_phone` text,
	`notes` text,
	`created_at` text DEFAULT (current_timestamp) NOT NULL
);
--> statement-breakpoint
CREATE TABLE `analytics_events` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`event_type` text NOT NULL,
	`article_id` integer,
	`category_id` integer,
	`ad_id` integer,
	`session_id` text,
	`traffic_source` text,
	`value` integer,
	`occurred_at` text DEFAULT (current_timestamp) NOT NULL,
	FOREIGN KEY (`article_id`) REFERENCES `articles`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`ad_id`) REFERENCES `ads`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `analytics_events_type_idx` ON `analytics_events` (`event_type`,`occurred_at`);--> statement-breakpoint
CREATE INDEX `analytics_events_article_idx` ON `analytics_events` (`article_id`);--> statement-breakpoint
CREATE TABLE `campaigns` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`advertiser_id` integer NOT NULL,
	`name` text NOT NULL,
	`start_date` text NOT NULL,
	`end_date` text NOT NULL,
	`is_active` integer DEFAULT true NOT NULL,
	`impression_limit` integer,
	`category_id` integer,
	`created_at` text DEFAULT (current_timestamp) NOT NULL,
	FOREIGN KEY (`advertiser_id`) REFERENCES `advertisers`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`category_id`) REFERENCES `categories`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `campaigns_advertiser_idx` ON `campaigns` (`advertiser_id`);--> statement-breakpoint
CREATE INDEX `campaigns_active_dates_idx` ON `campaigns` (`is_active`,`start_date`,`end_date`);--> statement-breakpoint
ALTER TABLE `articles` ADD `is_sponsored` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `articles` ADD `sponsor_advertiser_id` integer REFERENCES advertisers(id);--> statement-breakpoint
ALTER TABLE `articles` ADD `sponsor_campaign_id` integer REFERENCES campaigns(id);