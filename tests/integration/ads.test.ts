import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-ads.sqlite";
let closeDb: () => void;

describe("System reklamowy (integracyjny)", () => {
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

  it("wybiera aktywną reklamę w oknie dat i zapisuje wyświetlenie", async () => {
    const { createAdvertiser, createCampaign, createAd } = await import("@/src/modules/ads/mutations");
    const { selectAdForPlacement } = await import("@/src/modules/ads/selection");
    const { listAllAdsWithStats } = await import("@/src/modules/ads/queries");

    const advertiser = createAdvertiser({ name: "Lokalna Piekarnia", contactEmail: "kontakt@piekarnia.example" });
    const campaign = createCampaign({
      advertiserId: advertiser.id,
      name: "Promocja świąteczna",
      startDate: "2020-01-01",
      endDate: "2030-01-01",
    });
    const ad = createAd({
      campaignId: campaign.id,
      placement: "baner",
      targetUrl: "https://piekarnia.example/promocja",
      altText: "Promocja świąteczna w lokalnej piekarni",
    });

    const selected = selectAdForPlacement("baner", null);
    expect(selected?.id).toBe(ad.id);

    const stats = listAllAdsWithStats();
    const adStats = stats.find((s) => s.id === ad.id);
    expect(adStats?.impressionCount).toBe(1);
  });

  it("nie wybiera reklamy z wygasłej kampanii", async () => {
    const { createAdvertiser, createCampaign, createAd } = await import("@/src/modules/ads/mutations");
    const { selectAdForPlacement } = await import("@/src/modules/ads/selection");

    const advertiser = createAdvertiser({ name: "Zamknięta firma" });
    const campaign = createCampaign({
      advertiserId: advertiser.id,
      name: "Kampania z przeszłości",
      startDate: "2010-01-01",
      endDate: "2010-02-01",
    });
    createAd({
      campaignId: campaign.id,
      placement: "boks",
      targetUrl: "https://example.com",
      altText: "Reklama z przeszłości",
    });

    const selected = selectAdForPlacement("boks", null);
    expect(selected).toBeNull();
  });

  it("respektuje limit wyświetleń kampanii", async () => {
    const { createAdvertiser, createCampaign, createAd } = await import("@/src/modules/ads/mutations");
    const { selectAdForPlacement } = await import("@/src/modules/ads/selection");

    const advertiser = createAdvertiser({ name: "Firma z limitem" });
    const campaign = createCampaign({
      advertiserId: advertiser.id,
      name: "Kampania z limitem 1",
      startDate: "2020-01-01",
      endDate: "2030-01-01",
      impressionLimit: 1,
    });
    createAd({
      campaignId: campaign.id,
      placement: "miedzy_artykulami",
      targetUrl: "https://example.com/limit",
      altText: "Reklama z limitem",
    });

    const first = selectAdForPlacement("miedzy_artykulami", null);
    expect(first).not.toBeNull();

    const second = selectAdForPlacement("miedzy_artykulami", null);
    expect(second).toBeNull();
  });

  it("klik na reklamę jest zapisywany", async () => {
    const { createAdvertiser, createCampaign, createAd, recordAdClick } = await import(
      "@/src/modules/ads/mutations"
    );
    const { listAllAdsWithStats } = await import("@/src/modules/ads/queries");

    const advertiser = createAdvertiser({ name: "Firma do kliknięcia" });
    const campaign = createCampaign({
      advertiserId: advertiser.id,
      name: "Kampania klikalna",
      startDate: "2020-01-01",
      endDate: "2030-01-01",
    });
    const ad = createAd({
      campaignId: campaign.id,
      placement: "w_artykule",
      targetUrl: "https://example.com/klik",
      altText: "Reklama w artykule",
    });

    recordAdClick(ad.id);
    recordAdClick(ad.id);

    const stats = listAllAdsWithStats();
    const adStats = stats.find((s) => s.id === ad.id);
    expect(adStats?.clickCount).toBe(2);
  });
});
