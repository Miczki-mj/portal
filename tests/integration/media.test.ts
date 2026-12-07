import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const TEST_DB_PATH = "./data/database/test-media.sqlite";
let closeDb: () => void;
const createdMediaIds: number[] = [];

async function makeTestPngBuffer(width = 100, height = 60): Promise<Buffer> {
  return sharp({
    create: { width, height, channels: 3, background: { r: 10, g: 120, b: 200 } },
  })
    .png()
    .toBuffer();
}

describe("Biblioteka zdjęć (Etap VI, integracyjny)", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db, sqlite } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });
    closeDb = () => sqlite.close();
  });

  afterAll(async () => {
    const { deleteMedia } = await import("@/src/modules/media/mutations");
    for (const id of createdMediaIds) deleteMedia(id);

    closeDb();
    const full = path.resolve(process.cwd(), TEST_DB_PATH);
    for (const suffix of ["", "-wal", "-shm"]) {
      if (fs.existsSync(full + suffix)) fs.rmSync(full + suffix);
    }
  });

  it("zapisuje oryginał i trzy rozmiary WebP, zwraca poprawne wymiary", async () => {
    const { saveUploadedImage, MEDIA_DIR } = await import("@/src/modules/media/storage");

    const buffer = await makeTestPngBuffer(100, 60);
    const saved = await saveUploadedImage(buffer, "ratusz.png");

    expect(saved.width).toBe(100);
    expect(saved.height).toBe(60);
    expect(fs.existsSync(path.join(MEDIA_DIR, saved.originalPath))).toBe(true);
    expect(fs.existsSync(path.join(MEDIA_DIR, saved.webpPaths.thumbnail))).toBe(true);
    expect(fs.existsSync(path.join(MEDIA_DIR, saved.webpPaths.medium))).toBe(true);
    expect(fs.existsSync(path.join(MEDIA_DIR, saved.webpPaths.full))).toBe(true);

    fs.rmSync(path.dirname(path.join(MEDIA_DIR, saved.originalPath)), { recursive: true, force: true });
  });

  it("odrzuca uszkodzony/nieobsługiwany plik", async () => {
    const { saveUploadedImage, UnsupportedImageError } = await import("@/src/modules/media/storage");
    await expect(saveUploadedImage(Buffer.from("to nie jest obraz"), "zle.png")).rejects.toThrow(
      UnsupportedImageError
    );
  });

  it("tworzy zdjęcie tylko razem z kompletną licencją i pozwala je przypiąć do artykułu", async () => {
    const { saveUploadedImage } = await import("@/src/modules/media/storage");
    const { createMediaWithLicense, attachFeaturedMedia } = await import("@/src/modules/media/mutations");
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { getArticleById } = await import("@/src/modules/articles/queries");
    const { listMediaUsageHistory } = await import("@/src/modules/media/queries");

    const buffer = await makeTestPngBuffer();
    const saved = await saveUploadedImage(buffer, "sesja-rady.png");

    const item = createMediaWithLicense(
      {
        source: "Urząd Miasta",
        author: "Jan Kowalski",
        licenseBasis: "zdjecie_urzedowe",
        licenseNote: "",
        acquiredAt: "2026-01-01",
        caption: "Sesja rady miasta",
        altText: "Sala sesyjna podczas obrad rady miasta",
        tagNames: ["rada-miasta", "urzad"],
      },
      saved,
      null
    );
    createdMediaIds.push(item.id);

    const article = createAgentArticle({
      title: "Relacja z sesji rady miasta",
      lead: "Rada miasta obradowała w czwartek.",
      content: "Podczas sesji radni przyjęli kilka uchwał.",
      authorLabel: "Opracowanie wlasne",
    });

    attachFeaturedMedia(article.id, item.id);

    const updated = getArticleById(article.id);
    expect(updated?.featuredMediaId).toBe(item.id);

    const history = listMediaUsageHistory(item.id);
    expect(history).toHaveLength(1);
    expect(history[0].articleId).toBe(article.id);
    expect(history[0].detachedAt).toBeNull();
  });

  it("dopasowuje zdjęcie z biblioteki na podstawie zapytania Reportera AI", async () => {
    const { saveUploadedImage } = await import("@/src/modules/media/storage");
    const { createMediaWithLicense } = await import("@/src/modules/media/mutations");
    const { findMatchingMediaId } = await import("@/src/modules/agents/reporter/matchImage");

    const buffer = await makeTestPngBuffer();
    const saved = await saveUploadedImage(buffer, "remont-drogi.png");

    const item = createMediaWithLicense(
      {
        source: "Archiwum redakcji",
        author: "Redakcja Projekt BB",
        licenseBasis: "archiwum_redakcji",
        licenseNote: "",
        acquiredAt: "2026-01-01",
        caption: "Remont drogi w centrum miasta",
        altText: "Prace remontowe na drodze",
        tagNames: ["remont", "drogi"],
      },
      saved,
      null
    );
    createdMediaIds.push(item.id);

    const matched = findMatchingMediaId("remont drogi centrum miasta utrudnienia");
    expect(matched).toBe(item.id);

    const noMatch = findMatchingMediaId("festyn gminny koncert zespolu");
    expect(noMatch).toBeNull();
  });
});
