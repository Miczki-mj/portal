import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { FetchedItem } from "@/src/modules/sources/fetchers/types";

const TEST_DB_PATH = "./data/database/test-sources.sqlite";
let closeDb: () => void;

describe("monitoring źródeł (integracyjny)", () => {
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

  it("zapisuje nowe elementy i oznacza pobranie jako sukces", async () => {
    const { createSource } = await import("@/src/modules/sources/mutations");
    const { fetchAndStoreSource } = await import("@/src/modules/sources/runFetchCycle");
    const { listRecentItemsForSource } = await import("@/src/modules/sources/queries");

    const source = createSource({ name: "Testowe RSS", url: "https://example.com/feed.xml", type: "rss" });

    const fakeFetch = async (): Promise<FetchedItem[]> => [
      { externalId: "1", title: "Wiadomosc 1", link: "https://example.com/1", summary: "Opis", publishedAt: null },
      { externalId: "2", title: "Wiadomosc 2", link: "https://example.com/2", summary: "Opis", publishedAt: null },
    ];

    const summary = await fetchAndStoreSource(source, fakeFetch);

    expect(summary.status).toBe("sukces");
    expect(summary.newItems).toBe(2);
    expect(listRecentItemsForSource(source.id)).toHaveLength(2);
  });

  it("wykrywa brak zmian przy identycznej tresci (dedup)", async () => {
    const { createSource } = await import("@/src/modules/sources/mutations");
    const { fetchAndStoreSource } = await import("@/src/modules/sources/runFetchCycle");

    const source = createSource({ name: "Zrodlo bez zmian", url: "https://example.com/stale.xml", type: "rss" });

    const fakeFetch = async (): Promise<FetchedItem[]> => [
      { externalId: "x", title: "Taka sama wiadomosc", link: "https://example.com/x", summary: null, publishedAt: null },
    ];

    const first = await fetchAndStoreSource(source, fakeFetch);
    expect(first.status).toBe("sukces");

    const second = await fetchAndStoreSource(source, fakeFetch);
    expect(second.status).toBe("brak_zmian");
    expect(second.newItems).toBe(0);
  });

  it("rejestruje blad i zwieksza licznik consecutiveErrors", async () => {
    const { createSource } = await import("@/src/modules/sources/mutations");
    const { fetchAndStoreSource } = await import("@/src/modules/sources/runFetchCycle");
    const { getSourceById } = await import("@/src/modules/sources/queries");

    const source = createSource({ name: "Zrodlo z bledem", url: "https://example.com/broken.xml", type: "rss" });

    const failingFetch = async (): Promise<FetchedItem[]> => {
      throw new Error("Przykladowy blad pobierania");
    };

    const result = await fetchAndStoreSource(source, failingFetch);
    expect(result.status).toBe("blad");
    expect(result.errorMessage).toBe("Przykladowy blad pobierania");

    const updated = getSourceById(source.id);
    expect(updated?.consecutiveErrors).toBe(1);

    await fetchAndStoreSource(source, failingFetch);
    const updatedAgain = getSourceById(source.id);
    expect(updatedAgain?.consecutiveErrors).toBe(2);
  });
});
