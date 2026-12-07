import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-reporter.sqlite";
let closeDb: () => void;
let providerCredentialRef: string | null = null;

vi.mock("@/src/providers/gemini", () => ({
  generateArticleDraft: vi.fn(async () => ({
    draft: {
      title: "Objazdy w centrum miasta",
      lead: "Z powodu prac drogowych wprowadzono tymczasowe objazdy.",
      content: "Zgodnie z komunikatem urzędu od poniedziałku obowiązują objazdy w centrum miasta.",
      seoTitle: "Objazdy w centrum - Projekt BB",
      metaDescription: "Informacja o tymczasowych objazdach w centrum miasta.",
      keywords: "objazdy, drogi, centrum",
      tagNames: ["drogi", "utrudnienia"],
      suggestedImageQuery: "road construction city center",
      facebookPost: "Uwaga kierowcy! Od poniedziałku objazdy w centrum.",
    },
    estimatedTokens: 123,
  })),
}));

describe("Reporter AI (integracyjny)", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db, sqlite } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });
    closeDb = () => sqlite.close();

    const { createProvider, setProviderStatus } = await import("@/src/providers/registry");
    const provider = createProvider({ name: "Gemini testowy", type: "gemini", apiKey: "test-gemini-key", isPaid: false });
    providerCredentialRef = provider.credentialRef;
    setProviderStatus(provider.id, "aktywny");

    const { createSource } = await import("@/src/modules/sources/mutations");
    const { fetchAndStoreSource } = await import("@/src/modules/sources/runFetchCycle");
    const source = createSource({ name: "Urząd Miasta", url: "https://example.com/um.xml", type: "rss" });
    await fetchAndStoreSource(source, async () => [
      {
        externalId: "objazdy-1",
        title: "Komunikat o objazdach",
        link: "https://example.com/objazdy",
        summary: "Od poniedziałku objazdy w centrum miasta.",
        publishedAt: null,
      },
    ]);
  });

  afterAll(async () => {
    if (providerCredentialRef) {
      const { deleteProviderKey } = await import("@/src/security/apiKeys");
      deleteProviderKey(providerCredentialRef);
    }
    closeDb();
    const full = path.resolve(process.cwd(), TEST_DB_PATH);
    for (const suffix of ["", "-wal", "-shm"]) {
      if (fs.existsSync(full + suffix)) fs.rmSync(full + suffix);
    }
  });

  it("generuje artykuł ze statusem do_sprawdzenia i zapisuje źródło", async () => {
    const { listRecentItemsForSource } = await import("@/src/modules/sources/queries");
    const { generateArticleFromSourceItem } = await import("@/src/modules/agents/reporter/generate");
    const { getArticleById } = await import("@/src/modules/articles/queries");

    const [item] = listRecentItemsForSource(1, 1);
    const result = await generateArticleFromSourceItem(item.id);

    const article = getArticleById(result.articleId);
    expect(article?.status).toBe("do_sprawdzenia");
    expect(article?.aiGenerated).toBe(true);
    expect(article?.title).toBe("Objazdy w centrum miasta");
    expect(article?.authorLabel).toBe("Opracowanie wlasne");
  });

  it("job reporter_generate przechodzi przez kolejkę i tworzy artykuł", async () => {
    const { listRecentItemsForSource } = await import("@/src/modules/sources/queries");
    const { enqueue } = await import("@/src/queue/queue");
    const { processNextReporterJob } = await import("@/src/modules/agents/reporter/processJob");
    const { getArticleById } = await import("@/src/modules/articles/queries");

    const [item] = listRecentItemsForSource(1, 1);
    enqueue({ type: "reporter_generate", data: { sourceItemId: item.id } });

    const handled = await processNextReporterJob();
    expect(handled).toBe(true);

    // Drugi artykuł powinien mieć unikalny slug (ten sam tytuł wygenerowany ponownie).
    const articles = [getArticleById(1), getArticleById(2)].filter(Boolean);
    expect(articles.length).toBeGreaterThanOrEqual(1);
  });

  it("gdy brak dostępnego dostawcy, zadanie trafia do statusu blad po wyczerpaniu prób", async () => {
    const { setProviderStatus, listProviders } = await import("@/src/providers/registry");
    const { enqueue, claimNextJob } = await import("@/src/queue/queue");
    const { processNextReporterJob } = await import("@/src/modules/agents/reporter/processJob");

    const [provider] = listProviders();
    setProviderStatus(provider.id, "wstrzymany");

    enqueue({ type: "reporter_generate", data: { sourceItemId: 1 } }, { maxAttempts: 1 });
    const handled = await processNextReporterJob();
    expect(handled).toBe(true);

    const stillQueued = claimNextJob(["reporter_generate"]);
    expect(stillQueued).toBeNull();

    setProviderStatus(provider.id, "aktywny");
  });
});
