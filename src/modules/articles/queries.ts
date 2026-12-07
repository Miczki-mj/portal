import { and, desc, eq, like, or, sql } from "drizzle-orm";
import { db } from "@/src/database/client";
import { articles, articleVersions, categories, tags, articleTags, advertisers } from "@/src/database/schema";

export function listArticlesForKanban() {
  return db
    .select({
      id: articles.id,
      title: articles.title,
      status: articles.status,
      updatedAt: articles.updatedAt,
      categoryName: categories.name,
      isTestData: articles.isTestData,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .orderBy(desc(articles.updatedAt))
    .all();
}

export function getArticleById(id: number) {
  return db.select().from(articles).where(eq(articles.id, id)).get();
}

/**
 * Artykuły z ostatnich `sinceDays` dni, kandydaci do analizy podobieństwa
 * (Etap V) — bez odrzuconych, bo duplikat/aktualizacja odrzuconego materiału
 * nie ma sensu.
 */
export function listRecentArticlesForDedup(sinceDays = 14) {
  const since = new Date(Date.now() - sinceDays * 24 * 60 * 60 * 1000).toISOString();

  return db
    .select({ id: articles.id, title: articles.title, lead: articles.lead, createdAt: articles.createdAt })
    .from(articles)
    .where(and(sql`${articles.createdAt} >= ${since}`, sql`${articles.status} != 'odrzucone'`))
    .all();
}

/**
 * Prosty check duplikatów dla Redaktora AI (porównanie dokładnego, znormalizowanego
 * tytułu). Pełna analiza podobieństwa między wiele źródłami to Etap V.
 */
export function findDuplicateArticleByTitle(title: string, excludeId: number) {
  const normalized = title.trim().toLowerCase();

  return db
    .select()
    .from(articles)
    .where(and(sql`lower(trim(${articles.title})) = ${normalized}`, sql`${articles.id} != ${excludeId}`))
    .get();
}

export function getArticleBySlug(slug: string) {
  return db.select().from(articles).where(eq(articles.slug, slug)).get();
}

export function getArticleTagNames(articleId: number): string[] {
  const rows = db
    .select({ name: tags.name })
    .from(articleTags)
    .innerJoin(tags, eq(articleTags.tagId, tags.id))
    .where(eq(articleTags.articleId, articleId))
    .all();
  return rows.map((r) => r.name);
}

export function listArticleVersions(articleId: number) {
  return db
    .select()
    .from(articleVersions)
    .where(eq(articleVersions.articleId, articleId))
    .orderBy(desc(articleVersions.id))
    .all();
}

export function getArticleVersion(versionId: number) {
  return db.select().from(articleVersions).where(eq(articleVersions.id, versionId)).get();
}

export function listCategories() {
  return db.select().from(categories).orderBy(categories.name).all();
}

export function getCategoryBySlug(slug: string) {
  return db.select().from(categories).where(eq(categories.slug, slug)).get();
}

export interface PublishedArticlesFilter {
  categoryId?: number;
  searchQuery?: string;
  limit?: number;
  offset?: number;
}

export function listPublishedArticles(filter: PublishedArticlesFilter = {}) {
  const conditions = [eq(articles.status, "opublikowane")];

  if (filter.categoryId) {
    conditions.push(eq(articles.categoryId, filter.categoryId));
  }

  if (filter.searchQuery) {
    const term = `%${filter.searchQuery}%`;
    const searchCondition = or(like(articles.title, term), like(articles.content, term));
    if (searchCondition) conditions.push(searchCondition);
  }

  return db
    .select({
      id: articles.id,
      title: articles.title,
      lead: articles.lead,
      slug: articles.slug,
      publishedAt: articles.publishedAt,
      authorLabel: articles.authorLabel,
      categoryName: categories.name,
      categorySlug: categories.slug,
      isTestData: articles.isTestData,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(desc(articles.publishedAt))
    .limit(filter.limit ?? 20)
    .offset(filter.offset ?? 0)
    .all();
}

export function getPublishedArticleBySlug(slug: string) {
  return db
    .select({
      id: articles.id,
      title: articles.title,
      lead: articles.lead,
      content: articles.content,
      slug: articles.slug,
      seoTitle: articles.seoTitle,
      metaDescription: articles.metaDescription,
      publishedAt: articles.publishedAt,
      updatedAt: articles.updatedAt,
      createdAt: articles.createdAt,
      authorLabel: articles.authorLabel,
      categoryName: categories.name,
      categorySlug: categories.slug,
      isTestData: articles.isTestData,
      featuredMediaId: articles.featuredMediaId,
      videoEmbedUrl: articles.videoEmbedUrl,
      isSponsored: articles.isSponsored,
      sponsorAdvertiserName: advertisers.name,
    })
    .from(articles)
    .leftJoin(categories, eq(articles.categoryId, categories.id))
    .leftJoin(advertisers, eq(articles.sponsorAdvertiserId, advertisers.id))
    .where(and(eq(articles.slug, slug), eq(articles.status, "opublikowane")))
    .get();
}

export function incrementViewCount(articleId: number) {
  db.update(articles)
    .set({ viewCount: sql`${articles.viewCount} + 1` })
    .where(eq(articles.id, articleId))
    .run();
}

export function listRelatedArticles(categoryId: number | null, excludeId: number, limit = 4) {
  if (!categoryId) return [];
  return db
    .select({ id: articles.id, title: articles.title, slug: articles.slug, lead: articles.lead })
    .from(articles)
    .where(
      and(
        eq(articles.status, "opublikowane"),
        eq(articles.categoryId, categoryId),
        sql`${articles.id} != ${excludeId}`
      )
    )
    .orderBy(desc(articles.publishedAt))
    .limit(limit)
    .all();
}
