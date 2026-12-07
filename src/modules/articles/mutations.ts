import { eq, sql } from "drizzle-orm";
import { db } from "@/src/database/client";
import { articles, articleVersions, tags, articleTags, articleSources } from "@/src/database/schema";
import type { ArticleInput } from "@/src/shared/validation/article";
import { slugify } from "@/src/shared/validation/article";
import { sanitizeArticleHtml } from "@/src/shared/sanitizeArticleHtml";

function syncTags(articleId: number, tagNames: string[]) {
  db.delete(articleTags).where(eq(articleTags.articleId, articleId)).run();

  for (const rawName of tagNames) {
    const name = rawName.trim();
    if (!name) continue;
    const slug = slugify(name);

    let tag = db.select().from(tags).where(eq(tags.slug, slug)).get();
    if (!tag) {
      const inserted = db.insert(tags).values({ name, slug }).returning().get();
      tag = inserted;
    }
    db.insert(articleTags).values({ articleId, tagId: tag.id }).run();
  }
}

function saveVersionSnapshot(
  articleId: number,
  data: Pick<ArticleInput, "title" | "lead" | "content" | "status" | "editorNote">,
  editedByUserId: number
) {
  db.insert(articleVersions)
    .values({
      articleId,
      title: data.title,
      lead: data.lead,
      content: data.content,
      status: data.status,
      editorNote: data.editorNote || null,
      editedByUserId,
    })
    .run();
}

export type AiAuthorLabel =
  | "Redakcja Projekt BB"
  | "Opracowanie wlasne"
  | "Informacja prasowa"
  | "Material partnerski";

export function makeUniqueSlug(title: string): string {
  const base = slugify(title) || "artykul";
  let candidate = base;
  let suffix = 2;

  while (db.select({ id: articles.id }).from(articles).where(eq(articles.slug, candidate)).get()) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }

  return candidate;
}

export interface CreateAgentArticleInput {
  title: string;
  lead: string;
  content: string;
  seoTitle?: string | null;
  metaDescription?: string | null;
  keywords?: string | null;
  authorLabel: AiAuthorLabel;
  tagNames?: string[];
  facebookPostDraft?: string | null;
}

/**
 * Tworzy artykuł wygenerowany przez Reportera AI. Zawsze trafia do kolumny
 * "Do sprawdzenia" ze statusem aiGenerated=true — Reporter nigdy nie
 * publikuje artykułu sam, kontrolę wykonuje Redaktor Naczelny AI.
 */
export function createAgentArticle(input: CreateAgentArticleInput) {
  const slug = makeUniqueSlug(input.title);

  const article = db
    .insert(articles)
    .values({
      title: input.title,
      lead: input.lead,
      content: sanitizeArticleHtml(input.content),
      slug,
      seoTitle: input.seoTitle || null,
      metaDescription: input.metaDescription || null,
      keywords: input.keywords || null,
      status: "do_sprawdzenia",
      authorLabel: input.authorLabel,
      aiGenerated: true,
      riskLevel: "nieznane",
      facebookPostDraft: input.facebookPostDraft || null,
    })
    .returning()
    .get();

  syncTags(article.id, input.tagNames ?? []);

  return article;
}

export function addArticleSource(articleId: number, source: { sourceItemId?: number | null; label: string; url?: string | null }) {
  db.insert(articleSources)
    .values({
      articleId,
      sourceItemId: source.sourceItemId ?? null,
      label: source.label,
      url: source.url ?? null,
    })
    .run();
}

export interface ReviseAgentArticleInput {
  title: string;
  lead: string;
  content: string;
  seoTitle?: string | null;
  metaDescription?: string | null;
  keywords?: string | null;
  tagNames?: string[];
  updateNote: string;
}

/**
 * Aktualizuje istniejący artykuł na podstawie nowego materiału od Reportera
 * AI (Etap V — duplikaty i aktualizacje). Zawsze najpierw zachowuje
 * poprzednią treść jako wersję historyczną — nigdy nie nadpisuje bez śladu
 * (prompt.md pkt 6). Status wraca do "do_sprawdzenia" do ponownej kontroli
 * Redaktora.
 */
export function updateArticleFromAgentRevision(articleId: number, input: ReviseAgentArticleInput) {
  const current = db.select().from(articles).where(eq(articles.id, articleId)).get();
  if (!current) throw new Error("Artykul nie istnieje");

  db.insert(articleVersions)
    .values({
      articleId,
      title: current.title,
      lead: current.lead,
      content: current.content,
      status: current.status,
      editorNote: `Automatyczna aktualizacja przez Reportera AI: ${input.updateNote}`,
      editedByUserId: null,
    })
    .run();

  const updated = db
    .update(articles)
    .set({
      title: input.title,
      lead: input.lead,
      content: sanitizeArticleHtml(input.content),
      seoTitle: input.seoTitle || null,
      metaDescription: input.metaDescription || null,
      keywords: input.keywords || null,
      status: "do_sprawdzenia",
      riskLevel: "nieznane",
      updatedAt: sql`(current_timestamp)`,
    })
    .where(eq(articles.id, articleId))
    .returning()
    .get();

  syncTags(articleId, input.tagNames ?? []);

  return updated;
}

export interface ApplyRedaktorDecisionInput {
  status: "opublikowane" | "oczekuje_na_administratora" | "odrzucone" | "do_poprawy";
  riskLevel: "niskie" | "wysokie" | "nieznane";
  requiresAdminApproval: boolean;
}

/** Zapisuje efekt decyzji Redaktora Naczelnego AI na artykule (prompt.md 4.2). */
export function applyRedaktorDecision(articleId: number, input: ApplyRedaktorDecisionInput) {
  const current = db.select().from(articles).where(eq(articles.id, articleId)).get();
  if (!current) throw new Error("Artykul nie istnieje");

  const becamePublished = input.status === "opublikowane" && current.status !== "opublikowane";

  return db
    .update(articles)
    .set({
      status: input.status,
      riskLevel: input.riskLevel,
      requiresAdminApproval: input.requiresAdminApproval,
      updatedAt: sql`(current_timestamp)`,
      publishedAt: becamePublished ? new Date().toISOString() : current.publishedAt,
    })
    .where(eq(articles.id, articleId))
    .returning()
    .get();
}

export function setArticleVideoEmbedUrl(articleId: number, videoEmbedUrl: string | null) {
  db.update(articles)
    .set({ videoEmbedUrl, updatedAt: sql`(current_timestamp)` })
    .where(eq(articles.id, articleId))
    .run();
}

/**
 * Oznaczenie artykułu sponsorowanego (prompt.md pkt 12 — "Każdy taki
 * materiał musi być jednoznacznie oznaczony"). `isSponsored` i reklamodawca
 * zmieniają się zawsze razem — nie ma stanu "sponsorowany bez wiadomo
 * przez kogo".
 */
export function setArticleSponsorship(
  articleId: number,
  sponsorship: { isSponsored: true; advertiserId: number; campaignId: number | null } | { isSponsored: false }
) {
  db.update(articles)
    .set({
      isSponsored: sponsorship.isSponsored,
      sponsorAdvertiserId: sponsorship.isSponsored ? sponsorship.advertiserId : null,
      sponsorCampaignId: sponsorship.isSponsored ? sponsorship.campaignId : null,
      updatedAt: sql`(current_timestamp)`,
    })
    .where(eq(articles.id, articleId))
    .run();
}

export function createArticle(input: ArticleInput, createdByUserId: number) {
  const now = new Date().toISOString();
  const publishedAt = input.status === "opublikowane" ? now : null;

  const article = db
    .insert(articles)
    .values({
      title: input.title,
      lead: input.lead,
      content: sanitizeArticleHtml(input.content),
      slug: input.slug,
      seoTitle: input.seoTitle || null,
      metaDescription: input.metaDescription || null,
      keywords: input.keywords || null,
      categoryId: input.categoryId ?? null,
      status: input.status,
      authorLabel: input.authorLabel,
      eventDate: input.eventDate || null,
      publishedAt,
    })
    .returning()
    .get();

  syncTags(article.id, input.tagNames ?? []);
  saveVersionSnapshot(article.id, input, createdByUserId);

  return article;
}

export function updateArticle(articleId: number, input: ArticleInput, editedByUserId: number) {
  const current = db.select().from(articles).where(eq(articles.id, articleId)).get();
  if (!current) throw new Error("Artykul nie istnieje");

  const becamePublished = input.status === "opublikowane" && current.status !== "opublikowane";

  const updated = db
    .update(articles)
    .set({
      title: input.title,
      lead: input.lead,
      content: sanitizeArticleHtml(input.content),
      slug: input.slug,
      seoTitle: input.seoTitle || null,
      metaDescription: input.metaDescription || null,
      keywords: input.keywords || null,
      categoryId: input.categoryId ?? null,
      status: input.status,
      authorLabel: input.authorLabel,
      eventDate: input.eventDate || null,
      updatedAt: sql`(current_timestamp)`,
      publishedAt: becamePublished ? new Date().toISOString() : current.publishedAt,
    })
    .where(eq(articles.id, articleId))
    .returning()
    .get();

  syncTags(articleId, input.tagNames ?? []);
  saveVersionSnapshot(articleId, input, editedByUserId);

  return updated;
}

export function updateArticleStatus(articleId: number, status: ArticleInput["status"], userId: number) {
  const current = db.select().from(articles).where(eq(articles.id, articleId)).get();
  if (!current) throw new Error("Artykul nie istnieje");

  const becamePublished = status === "opublikowane" && current.status !== "opublikowane";

  db.update(articles)
    .set({
      status,
      updatedAt: sql`(current_timestamp)`,
      publishedAt: becamePublished ? new Date().toISOString() : current.publishedAt,
    })
    .where(eq(articles.id, articleId))
    .run();

  saveVersionSnapshot(
    articleId,
    { title: current.title, lead: current.lead, content: current.content, status, editorNote: "" },
    userId
  );
}

export function restoreArticleVersion(articleId: number, versionId: number, userId: number) {
  const version = db.select().from(articleVersions).where(eq(articleVersions.id, versionId)).get();
  if (!version || version.articleId !== articleId) throw new Error("Wersja nie istnieje");

  db.update(articles)
    .set({
      title: version.title,
      lead: version.lead,
      content: version.content,
      status: version.status,
      updatedAt: sql`(current_timestamp)`,
    })
    .where(eq(articles.id, articleId))
    .run();

  saveVersionSnapshot(
    articleId,
    {
      title: version.title,
      lead: version.lead,
      content: version.content,
      status: version.status,
      editorNote: `Przywrocono wersje z ${version.createdAt}`,
    },
    userId
  );
}
