import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, index, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  login: text("login").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  lastLoginAt: text("last_login_at"),
  failedLoginAttempts: integer("failed_login_attempts").notNull().default(0),
  lockedUntil: text("locked_until"),
});

export const sessions = sqliteTable("sessions", {
  id: text("id").primaryKey(),
  userId: integer("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  lastActivityAt: text("last_activity_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  expiresAt: text("expires_at").notNull(),
});

export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey(),
  value: text("value").notNull(),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(current_timestamp)`),
});

export const auditLogs = sqliteTable("audit_logs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  userId: integer("user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  details: text("details"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
});

export const ARTICLE_STATUSES = [
  "nowe",
  "w_opracowaniu",
  "do_sprawdzenia",
  "do_poprawy",
  "oczekuje_na_administratora",
  "zaplanowane",
  "opublikowane",
  "odrzucone",
] as const;

export const categories = sqliteTable("categories", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
  description: text("description"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
});

export const tags = sqliteTable("tags", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  slug: text("slug").notNull().unique(),
});

export const RISK_LEVELS = ["niskie", "wysokie", "nieznane"] as const;

export const MEDIA_LICENSE_BASES = [
  "archiwum_redakcji",
  "zdjecie_urzedowe",
  "materialy_organizatora",
  "bank_zdjec_darmowy",
  "zgoda_autora",
] as const;

export const media = sqliteTable("media", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  filename: text("filename").notNull(),
  originalPath: text("original_path").notNull(),
  webpPaths: text("webp_paths").notNull(), // JSON: { thumbnail, medium, full }
  width: integer("width").notNull(),
  height: integer("height").notNull(),
  fileSizeBytes: integer("file_size_bytes").notNull(),
  caption: text("caption"),
  altText: text("alt_text").notNull(),
  isTestData: integer("is_test_data", { mode: "boolean" }).notNull().default(false),
  uploadedByUserId: integer("uploaded_by_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("media_created_idx").on(table.createdAt),
]);

export const mediaLicenses = sqliteTable("media_licenses", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  mediaId: integer("media_id")
    .notNull()
    .references(() => media.id, { onDelete: "cascade" })
    .unique(),
  source: text("source").notNull(),
  author: text("author").notNull(),
  licenseBasis: text("license_basis", { enum: MEDIA_LICENSE_BASES }).notNull(),
  licenseNote: text("license_note"),
  acquiredAt: text("acquired_at").notNull(),
}, (table) => [
  index("media_licenses_media_idx").on(table.mediaId),
]);

export const mediaTags = sqliteTable("media_tags", {
  mediaId: integer("media_id")
    .notNull()
    .references(() => media.id, { onDelete: "cascade" }),
  tagId: integer("tag_id")
    .notNull()
    .references(() => tags.id, { onDelete: "cascade" }),
}, (table) => [
  uniqueIndex("media_tags_unique_idx").on(table.mediaId, table.tagId),
]);

export const articles = sqliteTable("articles", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  lead: text("lead").notNull(),
  content: text("content").notNull(),
  slug: text("slug").notNull().unique(),
  seoTitle: text("seo_title"),
  metaDescription: text("meta_description"),
  keywords: text("keywords"),
  categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
  status: text("status", { enum: ARTICLE_STATUSES }).notNull().default("nowe"),
  authorLabel: text("author_label").notNull().default("Redakcja Projekt BB"),
  isTestData: integer("is_test_data", { mode: "boolean" }).notNull().default(false),
  eventDate: text("event_date"),
  riskLevel: text("risk_level", { enum: RISK_LEVELS }),
  aiGenerated: integer("ai_generated", { mode: "boolean" }).notNull().default(false),
  requiresAdminApproval: integer("requires_admin_approval", { mode: "boolean" }).notNull().default(false),
  featuredMediaId: integer("featured_media_id").references(() => media.id, { onDelete: "set null" }),
  videoEmbedUrl: text("video_embed_url"),
  isSponsored: integer("is_sponsored", { mode: "boolean" }).notNull().default(false),
  sponsorAdvertiserId: integer("sponsor_advertiser_id").references(() => advertisers.id, { onDelete: "set null" }),
  sponsorCampaignId: integer("sponsor_campaign_id").references(() => campaigns.id, { onDelete: "set null" }),
  facebookPostDraft: text("facebook_post_draft"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  publishedAt: text("published_at"),
  viewCount: integer("view_count").notNull().default(0),
}, (table) => [
  index("articles_status_published_idx").on(table.status, table.publishedAt),
  index("articles_category_idx").on(table.categoryId),
]);

export const articleSources = sqliteTable("article_sources", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  articleId: integer("article_id")
    .notNull()
    .references(() => articles.id, { onDelete: "cascade" }),
  sourceItemId: integer("source_item_id").references(() => sourceItems.id, { onDelete: "set null" }),
  label: text("label").notNull(),
  url: text("url"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("article_sources_article_idx").on(table.articleId),
]);

export const mediaUsages = sqliteTable("media_usages", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  mediaId: integer("media_id")
    .notNull()
    .references(() => media.id, { onDelete: "cascade" }),
  articleId: integer("article_id")
    .notNull()
    .references(() => articles.id, { onDelete: "cascade" }),
  attachedAt: text("attached_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  detachedAt: text("detached_at"),
}, (table) => [
  index("media_usages_media_idx").on(table.mediaId),
  index("media_usages_article_idx").on(table.articleId),
]);

export const articleTags = sqliteTable("article_tags", {
  articleId: integer("article_id")
    .notNull()
    .references(() => articles.id, { onDelete: "cascade" }),
  tagId: integer("tag_id")
    .notNull()
    .references(() => tags.id, { onDelete: "cascade" }),
}, (table) => [
  uniqueIndex("article_tags_unique_idx").on(table.articleId, table.tagId),
]);

export const SOURCE_TYPES = ["rss", "strona_www"] as const;
export const SOURCE_STATUSES = ["aktywne", "wstrzymane", "oczekuje_na_akceptacje"] as const;
export const FETCH_STATUSES = ["sukces", "blad", "brak_zmian"] as const;

export const sources = sqliteTable("sources", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  url: text("url").notNull().unique(),
  type: text("type", { enum: SOURCE_TYPES }).notNull(),
  status: text("status", { enum: SOURCE_STATUSES }).notNull().default("oczekuje_na_akceptacje"),
  description: text("description"),
  lastFetchedAt: text("last_fetched_at"),
  lastSuccessAt: text("last_success_at"),
  consecutiveErrors: integer("consecutive_errors").notNull().default(0),
  isTestData: integer("is_test_data", { mode: "boolean" }).notNull().default(false),
  autoApproveEvents: integer("auto_approve_events", { mode: "boolean" }).notNull().default(false),
  isCrisisSource: integer("is_crisis_source", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
});

export const sourceFetches = sqliteTable("source_fetches", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sourceId: integer("source_id")
    .notNull()
    .references(() => sources.id, { onDelete: "cascade" }),
  status: text("status", { enum: FETCH_STATUSES }).notNull(),
  itemsFound: integer("items_found").notNull().default(0),
  newItems: integer("new_items").notNull().default(0),
  errorMessage: text("error_message"),
  startedAt: text("started_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  durationMs: integer("duration_ms"),
}, (table) => [
  index("source_fetches_source_idx").on(table.sourceId, table.startedAt),
]);

export const sourceItems = sqliteTable("source_items", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  sourceId: integer("source_id")
    .notNull()
    .references(() => sources.id, { onDelete: "cascade" }),
  externalId: text("external_id").notNull(),
  title: text("title").notNull(),
  link: text("link"),
  summary: text("summary"),
  contentHash: text("content_hash").notNull(),
  publishedAt: text("published_at"),
  fetchedAt: text("fetched_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  processedAt: text("processed_at"),
}, (table) => [
  uniqueIndex("source_items_unique_idx").on(table.sourceId, table.externalId),
  index("source_items_hash_idx").on(table.contentHash),
]);

export const PROVIDER_STATUSES = ["aktywny", "wstrzymany", "blad"] as const;

export const providers = sqliteTable("providers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull().unique(),
  type: text("type").notNull(),
  status: text("status", { enum: PROVIDER_STATUSES }).notNull().default("wstrzymany"),
  isPaid: integer("is_paid", { mode: "boolean" }).notNull().default(false),
  allowPaid: integer("allow_paid", { mode: "boolean" }).notNull().default(false),
  priority: integer("priority").notNull().default(100),
  dailyLimit: integer("daily_limit"),
  monthlyLimit: integer("monthly_limit"),
  credentialRef: text("credential_ref"),
  lastError: text("last_error"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("providers_status_priority_idx").on(table.status, table.priority),
]);

export const providerUsage = sqliteTable("provider_usage", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  providerId: integer("provider_id")
    .notNull()
    .references(() => providers.id, { onDelete: "cascade" }),
  date: text("date").notNull(),
  requestCount: integer("request_count").notNull().default(0),
  tokenCount: integer("token_count").notNull().default(0),
  estimatedCost: integer("estimated_cost").notNull().default(0),
  errorCount: integer("error_count").notNull().default(0),
}, (table) => [
  uniqueIndex("provider_usage_unique_idx").on(table.providerId, table.date),
]);

export const JOB_TYPES = [
  "reporter_generate",
  "reporter_revise",
  "redaktor_review",
] as const;

export const JOB_STATUSES = [
  "oczekuje",
  "w_trakcie",
  "sukces",
  "blad",
  "odlozone",
] as const;

export const jobs = sqliteTable("jobs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  type: text("type", { enum: JOB_TYPES }).notNull(),
  status: text("status", { enum: JOB_STATUSES }).notNull().default("oczekuje"),
  priority: integer("priority").notNull().default(100),
  payload: text("payload").notNull(),
  attempts: integer("attempts").notNull().default(0),
  maxAttempts: integer("max_attempts").notNull().default(3),
  nextAttemptAt: text("next_attempt_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  lastError: text("last_error"),
  sourceItemId: integer("source_item_id").references(() => sourceItems.id, { onDelete: "set null" }),
  articleId: integer("article_id").references(() => articles.id, { onDelete: "set null" }),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("jobs_status_next_attempt_idx").on(table.status, table.nextAttemptAt),
  index("jobs_type_status_idx").on(table.type, table.status),
]);

export const jobAttempts = sqliteTable("job_attempts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  jobId: integer("job_id")
    .notNull()
    .references(() => jobs.id, { onDelete: "cascade" }),
  attemptNumber: integer("attempt_number").notNull(),
  status: text("status", { enum: JOB_STATUSES }).notNull(),
  startedAt: text("started_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  finishedAt: text("finished_at"),
  errorMessage: text("error_message"),
}, (table) => [
  index("job_attempts_job_idx").on(table.jobId),
]);

export const AGENT_TYPES = ["reporter", "redaktor"] as const;
export const AGENT_RUN_STATUSES = ["sukces", "blad"] as const;

export const agentRuns = sqliteTable("agent_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  agentType: text("agent_type", { enum: AGENT_TYPES }).notNull(),
  jobId: integer("job_id").references(() => jobs.id, { onDelete: "set null" }),
  providerId: integer("provider_id").references(() => providers.id, { onDelete: "set null" }),
  articleId: integer("article_id").references(() => articles.id, { onDelete: "set null" }),
  status: text("status", { enum: AGENT_RUN_STATUSES }).notNull(),
  inputSummary: text("input_summary"),
  outputSummary: text("output_summary"),
  errorMessage: text("error_message"),
  durationMs: integer("duration_ms"),
  estimatedCost: integer("estimated_cost").notNull().default(0),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("agent_runs_job_idx").on(table.jobId),
  index("agent_runs_article_idx").on(table.articleId),
]);

export const AGENT_REVIEW_DECISIONS = [
  "akceptacja",
  "do_poprawy",
  "ponowna_kontrola",
  "odrzucenie",
  "do_administratora",
] as const;

export const agentReviews = sqliteTable("agent_reviews", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  articleId: integer("article_id")
    .notNull()
    .references(() => articles.id, { onDelete: "cascade" }),
  agentRunId: integer("agent_run_id")
    .notNull()
    .references(() => agentRuns.id, { onDelete: "cascade" }),
  decision: text("decision", { enum: AGENT_REVIEW_DECISIONS }).notNull(),
  riskLevel: text("risk_level", { enum: RISK_LEVELS }).notNull(),
  reasoning: text("reasoning"),
  issues: text("issues"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("agent_reviews_article_idx").on(table.articleId),
]);

export const articleVersions = sqliteTable("article_versions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  articleId: integer("article_id")
    .notNull()
    .references(() => articles.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  lead: text("lead").notNull(),
  content: text("content").notNull(),
  status: text("status", { enum: ARTICLE_STATUSES }).notNull(),
  editorNote: text("editor_note"),
  editedByUserId: integer("edited_by_user_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
});

export const APPROVAL_STATUSES = ["oczekuje", "zatwierdzone", "odrzucone"] as const;

export const events = sqliteTable("events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  startsAt: text("starts_at").notNull(),
  endsAt: text("ends_at"),
  location: text("location").notNull(),
  organizer: text("organizer"),
  sourceUrl: text("source_url"),
  sourceId: integer("source_id").references(() => sources.id, { onDelete: "set null" }),
  status: text("status", { enum: APPROVAL_STATUSES }).notNull().default("oczekuje"),
  isTestData: integer("is_test_data", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("events_status_starts_idx").on(table.status, table.startsAt),
]);

export const CLASSIFIED_CATEGORIES = [
  "praca",
  "nieruchomosci",
  "uslugi",
  "motoryzacja",
  "kupie",
  "sprzedam",
  "oddam_za_darmo",
] as const;

export const classifieds = sqliteTable("classifieds", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  category: text("category", { enum: CLASSIFIED_CATEGORIES }).notNull(),
  contactInfo: text("contact_info").notNull(),
  status: text("status", { enum: APPROVAL_STATUSES }).notNull().default("oczekuje"),
  rejectionReason: text("rejection_reason"),
  isTestData: integer("is_test_data", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("classifieds_status_idx").on(table.status, table.createdAt),
]);

export const weatherSnapshots = sqliteTable("weather_snapshots", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  providerName: text("provider_name").notNull(),
  currentJson: text("current_json").notNull(),
  forecastJson: text("forecast_json").notNull(),
  warningsJson: text("warnings_json"),
  fetchedAt: text("fetched_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("weather_snapshots_fetched_idx").on(table.fetchedAt),
]);

export const ALERT_LEVELS = ["informacja", "ostrzezenie", "alarm"] as const;
export const ALERT_STATUSES = ["aktywny", "wygasly", "odwolany"] as const;

export const alerts = sqliteTable("alerts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  title: text("title").notNull(),
  content: text("content").notNull(),
  level: text("level", { enum: ALERT_LEVELS }).notNull(),
  source: text("source").notNull(),
  status: text("status", { enum: ALERT_STATUSES }).notNull().default("aktywny"),
  sourceId: integer("source_id").references(() => sources.id, { onDelete: "set null" }),
  publishedAt: text("published_at")
    .notNull()
    .default(sql`(current_timestamp)`),
  expiresAt: text("expires_at").notNull(),
  revokedAt: text("revoked_at"),
  isTestData: integer("is_test_data", { mode: "boolean" }).notNull().default(false),
}, (table) => [
  index("alerts_status_expires_idx").on(table.status, table.expiresAt),
]);

export const advertisers = sqliteTable("advertisers", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  name: text("name").notNull(),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  notes: text("notes"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
});

export const campaigns = sqliteTable("campaigns", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  advertiserId: integer("advertiser_id")
    .notNull()
    .references(() => advertisers.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  impressionLimit: integer("impression_limit"),
  categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("campaigns_advertiser_idx").on(table.advertiserId),
  index("campaigns_active_dates_idx").on(table.isActive, table.startDate, table.endDate),
]);

export const AD_PLACEMENTS = ["baner", "boks", "miedzy_artykulami", "w_artykule"] as const;

export const ads = sqliteTable("ads", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  campaignId: integer("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),
  placement: text("placement", { enum: AD_PLACEMENTS }).notNull(),
  mediaId: integer("media_id").references(() => media.id, { onDelete: "set null" }),
  targetUrl: text("target_url").notNull(),
  altText: text("alt_text").notNull(),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("ads_campaign_idx").on(table.campaignId),
  index("ads_placement_active_idx").on(table.placement, table.isActive),
]);

export const adImpressions = sqliteTable("ad_impressions", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  adId: integer("ad_id")
    .notNull()
    .references(() => ads.id, { onDelete: "cascade" }),
  occurredAt: text("occurred_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("ad_impressions_ad_idx").on(table.adId, table.occurredAt),
]);

export const adClicks = sqliteTable("ad_clicks", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  adId: integer("ad_id")
    .notNull()
    .references(() => ads.id, { onDelete: "cascade" }),
  occurredAt: text("occurred_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("ad_clicks_ad_idx").on(table.adId, table.occurredAt),
]);

export const ANALYTICS_EVENT_TYPES = ["page_view", "read_time", "ad_impression", "ad_click"] as const;

export const analyticsEvents = sqliteTable("analytics_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  eventType: text("event_type", { enum: ANALYTICS_EVENT_TYPES }).notNull(),
  articleId: integer("article_id").references(() => articles.id, { onDelete: "set null" }),
  categoryId: integer("category_id").references(() => categories.id, { onDelete: "set null" }),
  adId: integer("ad_id").references(() => ads.id, { onDelete: "set null" }),
  sessionId: text("session_id"),
  trafficSource: text("traffic_source"),
  value: integer("value"),
  occurredAt: text("occurred_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("analytics_events_type_idx").on(table.eventType, table.occurredAt),
  index("analytics_events_article_idx").on(table.articleId),
]);

export const NOTIFICATION_TYPES = [
  "nowy_artykul",
  "do_zatwierdzenia",
  "blad_agenta",
  "problem_zrodla",
  "limit_wykorzystania",
  "problem_systemowy",
] as const;

export const notifications = sqliteTable("notifications", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  type: text("type", { enum: NOTIFICATION_TYPES }).notNull(),
  title: text("title").notNull(),
  message: text("message").notNull(),
  link: text("link"),
  isRead: integer("is_read", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("notifications_read_created_idx").on(table.isRead, table.createdAt),
]);

export const FACEBOOK_POST_STATUSES = [
  "do_opublikowania",
  "opublikowany_automatycznie",
  "opublikowany_recznie",
  "blad",
] as const;

export const facebookPosts = sqliteTable("facebook_posts", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  articleId: integer("article_id")
    .notNull()
    .references(() => articles.id, { onDelete: "cascade" }),
  postText: text("post_text").notNull(),
  status: text("status", { enum: FACEBOOK_POST_STATUSES }).notNull().default("do_opublikowania"),
  isAutomatic: integer("is_automatic", { mode: "boolean" }).notNull().default(false),
  errorMessage: text("error_message"),
  publishedAt: text("published_at"),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(current_timestamp)`),
}, (table) => [
  index("facebook_posts_article_idx").on(table.articleId),
  index("facebook_posts_status_idx").on(table.status),
]);
