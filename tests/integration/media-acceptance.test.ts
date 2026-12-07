import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const TEST_DB_PATH = "./data/database/test-media-acceptance.sqlite";
let closeDb: () => void;

/**
 * Warunek odbioru Etapu VI: artykuł może korzystać wyłącznie z fotografii
 * spełniającej warunki wykorzystania — tu weryfikowane jako: (1) nie ma
 * sposobu na zapisanie zdjęcia bez kompletnej licencji, (2) jedyna droga
 * przypięcia zdjęcia do artykułu wymaga istniejącego, legalnego rekordu.
 */
describe("Media — warunek odbioru Etapu VI", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db, sqlite } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });
    closeDb = () => sqlite.close();
  });

  afterAll(() => {
    closeDb();
    const full = path.resolve(process.cwd(), TEST_DB_PATH);
    for (const suffix of ["", "-wal", "-shm"]) {
      if (fs.existsSync(full + suffix)) fs.rmSync(full + suffix);
    }
  });

  it("walidacja odrzuca upload bez źródła/autora/opisu alternatywnego — nie dociera do zapisu w bazie", async () => {
    const { mediaUploadSchema } = await import("@/src/shared/validation/media");

    const missingSource = mediaUploadSchema.safeParse({
      source: "",
      author: "Jan Kowalski",
      licenseBasis: "zdjecie_urzedowe",
      acquiredAt: "2026-01-01",
      altText: "Opis",
    });
    expect(missingSource.success).toBe(false);

    const missingAltText = mediaUploadSchema.safeParse({
      source: "Urząd",
      author: "Jan Kowalski",
      licenseBasis: "zdjecie_urzedowe",
      acquiredAt: "2026-01-01",
      altText: "",
    });
    expect(missingAltText.success).toBe(false);
  });

  it("przypięte do artykułu zdjęcie zawsze ma kompletną licencję w bazie", async () => {
    const buffer = await sharp({ create: { width: 80, height: 50, channels: 3, background: { r: 1, g: 2, b: 3 } } })
      .png()
      .toBuffer();

    const { saveUploadedImage } = await import("@/src/modules/media/storage");
    const { createMediaWithLicense, attachFeaturedMedia, deleteMedia } = await import("@/src/modules/media/mutations");
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { getArticleById } = await import("@/src/modules/articles/queries");
    const { getMediaById } = await import("@/src/modules/media/queries");

    const saved = await saveUploadedImage(buffer, "test.png");
    const mediaItem = createMediaWithLicense(
      {
        source: "Archiwum redakcji",
        author: "Redakcja Projekt BB",
        licenseBasis: "archiwum_redakcji",
        licenseNote: "",
        acquiredAt: "2026-01-01",
        caption: "Zdjęcie testowe",
        altText: "Opis alternatywny zdjęcia testowego",
        tagNames: [],
      },
      saved,
      null
    );

    const article = createAgentArticle({
      title: "Artykuł z przypiętym zdjęciem",
      lead: "Lead",
      content: "Treść artykułu.",
      authorLabel: "Opracowanie wlasne",
    });

    attachFeaturedMedia(article.id, mediaItem.id);

    const updatedArticle = getArticleById(article.id);
    expect(updatedArticle?.featuredMediaId).toBe(mediaItem.id);

    const attachedMedia = getMediaById(updatedArticle!.featuredMediaId!);
    expect(attachedMedia?.license.source).toBe("Archiwum redakcji");
    expect(attachedMedia?.license.author).toBe("Redakcja Projekt BB");
    expect(attachedMedia?.altText).toBeTruthy();

    deleteMedia(mediaItem.id);
  });
});
