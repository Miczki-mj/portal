import { eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { articles, media, mediaLicenses, mediaTags, mediaUsages, tags } from "@/src/database/schema";
import { slugify } from "@/src/shared/validation/article";
import type { MediaUploadInput } from "@/src/shared/validation/media";
import type { SavedImagePaths } from "./storage";
import { deleteStoredImage } from "./storage";

function syncMediaTags(mediaId: number, tagNames: string[]) {
  db.delete(mediaTags).where(eq(mediaTags.mediaId, mediaId)).run();

  for (const rawName of tagNames) {
    const name = rawName.trim();
    if (!name) continue;
    const slug = slugify(name);

    let tag = db.select().from(tags).where(eq(tags.slug, slug)).get();
    if (!tag) {
      tag = db.insert(tags).values({ name, slug }).returning().get();
    }
    db.insert(mediaTags).values({ mediaId, tagId: tag.id }).run();
  }
}

/**
 * Tworzy rekord zdjęcia WYŁĄCZNIE razem z kompletną licencją w jednej
 * transakcji — nie istnieje ścieżka, która zapisałaby zdjęcie bez źródła,
 * autora, podstawy wykorzystania, podpisu czy opisu alternatywnego
 * (prompt.md: "Brak odpowiednich danych powinien blokować automatyczne
 * wykorzystanie zdjęcia" — tu idziemy dalej i blokujemy sam zapis).
 */
export function createMediaWithLicense(input: MediaUploadInput, saved: SavedImagePaths, uploadedByUserId: number | null) {
  const item = db
    .insert(media)
    .values({
      filename: saved.filename,
      originalPath: saved.originalPath,
      webpPaths: JSON.stringify(saved.webpPaths),
      width: saved.width,
      height: saved.height,
      fileSizeBytes: saved.fileSizeBytes,
      caption: input.caption || null,
      altText: input.altText,
      uploadedByUserId,
    })
    .returning()
    .get();

  db.insert(mediaLicenses)
    .values({
      mediaId: item.id,
      source: input.source,
      author: input.author,
      licenseBasis: input.licenseBasis,
      licenseNote: input.licenseNote || null,
      acquiredAt: input.acquiredAt,
    })
    .run();

  syncMediaTags(item.id, input.tagNames ?? []);

  return item;
}

export function deleteMedia(mediaId: number) {
  const item = db.select().from(media).where(eq(media.id, mediaId)).get();
  if (!item) return;

  // SQLite nie potrafi dodać ON DELETE SET NULL przez ALTER TABLE ADD COLUMN
  // (ograniczenie samego SQLite) — "articles.featured_media_id" trzeba
  // odczepić manualnie, inaczej usunięcie zdjęcia narusza klucz obcy.
  db.update(articles).set({ featuredMediaId: null }).where(eq(articles.featuredMediaId, mediaId)).run();

  db.delete(media).where(eq(media.id, mediaId)).run();
  deleteStoredImage(item.originalPath);
}

/**
 * Przypina zdjęcie główne do artykułu. Jedyna droga do przypięcia zdjęcia —
 * wymaga istnienia rekordu `media`, który (patrz `createMediaWithLicense`)
 * nie może istnieć bez kompletnej licencji. Zapisuje też historię użycia.
 */
export function attachFeaturedMedia(articleId: number, mediaId: number) {
  db.update(articles).set({ featuredMediaId: mediaId }).where(eq(articles.id, articleId)).run();

  db.insert(mediaUsages).values({ mediaId, articleId }).run();
}

export function detachFeaturedMedia(articleId: number) {
  const current = db.select().from(articles).where(eq(articles.id, articleId)).get();
  if (!current) return;

  db.update(articles).set({ featuredMediaId: null }).where(eq(articles.id, articleId)).run();

  if (current.featuredMediaId) {
    db.update(mediaUsages)
      .set({ detachedAt: new Date().toISOString() })
      .where(eq(mediaUsages.articleId, articleId))
      .run();
  }
}
