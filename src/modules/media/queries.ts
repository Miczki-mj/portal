import { desc, eq, like, or } from "drizzle-orm";
import { db } from "@/src/database/client";
import { media, mediaLicenses, mediaTags, mediaUsages, tags, articles } from "@/src/database/schema";
import { mediaPublicUrl } from "./storage";

function parseWebpPaths(json: string): { thumbnail: string; medium: string; full: string } {
  return JSON.parse(json);
}

export interface MediaListItem {
  id: number;
  filename: string;
  altText: string;
  caption: string | null;
  thumbnailUrl: string;
  createdAt: string;
  source: string;
  author: string;
  licenseBasis: string;
}

export function listMedia(searchQuery?: string): MediaListItem[] {
  const conditions = searchQuery
    ? or(like(media.filename, `%${searchQuery}%`), like(media.caption, `%${searchQuery}%`))
    : undefined;

  const rows = db
    .select({
      id: media.id,
      filename: media.filename,
      altText: media.altText,
      caption: media.caption,
      webpPaths: media.webpPaths,
      createdAt: media.createdAt,
      source: mediaLicenses.source,
      author: mediaLicenses.author,
      licenseBasis: mediaLicenses.licenseBasis,
    })
    .from(media)
    .innerJoin(mediaLicenses, eq(mediaLicenses.mediaId, media.id))
    .where(conditions)
    .orderBy(desc(media.createdAt))
    .all();

  return rows.map((r) => ({
    id: r.id,
    filename: r.filename,
    altText: r.altText,
    caption: r.caption,
    thumbnailUrl: mediaPublicUrl(parseWebpPaths(r.webpPaths).thumbnail),
    createdAt: r.createdAt,
    source: r.source,
    author: r.author,
    licenseBasis: r.licenseBasis,
  }));
}

export interface MediaDetail {
  id: number;
  filename: string;
  altText: string;
  caption: string | null;
  width: number;
  height: number;
  fileSizeBytes: number;
  createdAt: string;
  urls: { thumbnail: string; medium: string; full: string; original: string };
  license: { source: string; author: string; licenseBasis: string; licenseNote: string | null; acquiredAt: string };
  tagNames: string[];
  usageCount: number;
}

export function getMediaById(id: number): MediaDetail | null {
  const item = db.select().from(media).where(eq(media.id, id)).get();
  if (!item) return null;

  const license = db.select().from(mediaLicenses).where(eq(mediaLicenses.mediaId, id)).get();
  if (!license) return null;

  const webpPaths = parseWebpPaths(item.webpPaths);

  const tagRows = db
    .select({ name: tags.name })
    .from(mediaTags)
    .innerJoin(tags, eq(mediaTags.tagId, tags.id))
    .where(eq(mediaTags.mediaId, id))
    .all();

  const usageCount = db.select().from(mediaUsages).where(eq(mediaUsages.mediaId, id)).all().length;

  return {
    id: item.id,
    filename: item.filename,
    altText: item.altText,
    caption: item.caption,
    width: item.width,
    height: item.height,
    fileSizeBytes: item.fileSizeBytes,
    createdAt: item.createdAt,
    urls: {
      thumbnail: mediaPublicUrl(webpPaths.thumbnail),
      medium: mediaPublicUrl(webpPaths.medium),
      full: mediaPublicUrl(webpPaths.full),
      original: mediaPublicUrl(item.originalPath),
    },
    license: {
      source: license.source,
      author: license.author,
      licenseBasis: license.licenseBasis,
      licenseNote: license.licenseNote,
      acquiredAt: license.acquiredAt,
    },
    tagNames: tagRows.map((t) => t.name),
    usageCount,
  };
}

export interface MediaUsageHistoryItem {
  articleId: number;
  articleTitle: string;
  attachedAt: string;
  detachedAt: string | null;
}

export function listMediaUsageHistory(mediaId: number): MediaUsageHistoryItem[] {
  return db
    .select({
      articleId: mediaUsages.articleId,
      articleTitle: articles.title,
      attachedAt: mediaUsages.attachedAt,
      detachedAt: mediaUsages.detachedAt,
    })
    .from(mediaUsages)
    .innerJoin(articles, eq(mediaUsages.articleId, articles.id))
    .where(eq(mediaUsages.mediaId, mediaId))
    .orderBy(desc(mediaUsages.attachedAt))
    .all();
}

/** Kandydaci do dopasowania przez Reportera AI — tylko tytuł/tagi/podpis, nigdy zewnętrzne wyszukiwanie. */
export interface MediaSearchCandidate {
  id: number;
  caption: string | null;
  altText: string;
  tagNames: string[];
}

export function listMediaForMatching(): MediaSearchCandidate[] {
  const items = db.select({ id: media.id, caption: media.caption, altText: media.altText }).from(media).all();

  return items.map((item) => {
    const tagRows = db
      .select({ name: tags.name })
      .from(mediaTags)
      .innerJoin(tags, eq(mediaTags.tagId, tags.id))
      .where(eq(mediaTags.mediaId, item.id))
      .all();

    return { id: item.id, caption: item.caption, altText: item.altText, tagNames: tagRows.map((t) => t.name) };
  });
}
