import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-sponsorship.sqlite";
let closeDb: () => void;

describe("Artykuły sponsorowane i AdSense (integracyjny)", () => {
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

  it("oznacza artykuł jako sponsorowany zawsze wraz z reklamodawcą", async () => {
    const { createAgentArticle, setArticleSponsorship } = await import("@/src/modules/articles/mutations");
    const { createAdvertiser } = await import("@/src/modules/ads/mutations");
    const { getArticleById } = await import("@/src/modules/articles/queries");

    const advertiser = createAdvertiser({ name: "Lokalna Firma Sponsor" });
    const article = createAgentArticle({
      title: "Materiał sponsorowany o nowej siłowni",
      lead: "Lead.",
      content: "Treść.",
      authorLabel: "Material partnerski",
    });

    setArticleSponsorship(article.id, { isSponsored: true, advertiserId: advertiser.id, campaignId: null });

    const updated = getArticleById(article.id);
    expect(updated?.isSponsored).toBe(true);
    expect(updated?.sponsorAdvertiserId).toBe(advertiser.id);
  });

  it("usunięcie oznaczenia czyści również powiązanie z reklamodawcą", async () => {
    const { createAgentArticle, setArticleSponsorship } = await import("@/src/modules/articles/mutations");
    const { createAdvertiser } = await import("@/src/modules/ads/mutations");
    const { getArticleById } = await import("@/src/modules/articles/queries");

    const advertiser = createAdvertiser({ name: "Inna Firma" });
    const article = createAgentArticle({
      title: "Kolejny materiał sponsorowany",
      lead: "Lead.",
      content: "Treść.",
      authorLabel: "Material partnerski",
    });
    setArticleSponsorship(article.id, { isSponsored: true, advertiserId: advertiser.id, campaignId: null });
    setArticleSponsorship(article.id, { isSponsored: false });

    const updated = getArticleById(article.id);
    expect(updated?.isSponsored).toBe(false);
    expect(updated?.sponsorAdvertiserId).toBeNull();
  });

  it("AdSense jest wyłączony domyślnie i nie włącza się bez publisher ID", async () => {
    const { getAdsenseConfig } = await import("@/src/modules/ads/adsense");
    const { setSetting } = await import("@/src/modules/settings/mutations");

    expect(getAdsenseConfig().enabled).toBe(false);

    setSetting("adsense_enabled", "true");
    // Zgoda włączona, ale bez publisher ID — nadal nieaktywny.
    expect(getAdsenseConfig().enabled).toBe(false);

    setSetting("adsense_publisher_id", "ca-pub-1234567890");
    expect(getAdsenseConfig().enabled).toBe(true);
  });
});
