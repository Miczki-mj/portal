import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-dedup-update.sqlite";
let closeDb: () => void;
let providerCredentialRef: string | null = null;

const draftMock = vi.fn();
const updateMock = vi.fn();

vi.mock("@/src/providers/gemini", () => ({
  generateArticleDraft: (...args: unknown[]) => draftMock(...args),
  generateArticleUpdate: (...args: unknown[]) => updateMock(...args),
}));

describe("Duplikaty i aktualizacje (Etap V, integracyjny)", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db, sqlite } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });
    closeDb = () => sqlite.close();

    const { createProvider, setProviderStatus } = await import("@/src/providers/registry");
    const provider = createProvider({ name: "Gemini dedup", type: "gemini", apiKey: "test-key-dedup", isPaid: false });
    providerCredentialRef = provider.credentialRef;
    setProviderStatus(provider.id, "aktywny");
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

  it("drugie źródło o tym samym zdarzeniu aktualizuje artykuł, nie tworzy duplikatu", async () => {
    draftMock.mockResolvedValueOnce({
      draft: {
        title: "Utrudnienia na ulicy Lipowej z powodu remontu",
        lead: "Policja informuje o utrudnieniach drogowych na ulicy Lipowej.",
        content: "Zgodnie z komunikatem policji od wtorku trwają utrudnienia na ulicy Lipowej z powodu remontu nawierzchni.",
        seoTitle: "Utrudnienia ulica Lipowa - Projekt BB",
        metaDescription: "Informacja o utrudnieniach na ulicy Lipowej.",
        keywords: "utrudnienia, remont, Lipowa",
        tagNames: ["drogi"],
        suggestedImageQuery: "road works",
        facebookPost: "Uwaga, utrudnienia na Lipowej!",
      },
      estimatedTokens: 40,
    });

    updateMock.mockResolvedValueOnce({
      draft: {
        title: "Utrudnienia na ulicy Lipowej z powodu remontu — zarządca podał termin zakończenia",
        lead: "Policja i zarządca drogi informują o utrudnieniach i terminie zakończenia prac.",
        content:
          "Zgodnie z komunikatem policji od wtorku trwają utrudnienia na ulicy Lipowej. Zarządca drogi podał, że remont zakończy się w piątek.",
        seoTitle: "Utrudnienia ulica Lipowa - termin - Projekt BB",
        metaDescription: "Aktualizacja: termin zakończenia remontu na ulicy Lipowej.",
        keywords: "utrudnienia, remont, Lipowa, termin",
        tagNames: ["drogi", "remont"],
        updateNote: "Dodano termin zakończenia prac podany przez zarządcę drogi.",
      },
      estimatedTokens: 45,
    });

    const { createSource } = await import("@/src/modules/sources/mutations");
    const { fetchAndStoreSource } = await import("@/src/modules/sources/runFetchCycle");
    const { listRecentItemsForSource } = await import("@/src/modules/sources/queries");
    const { enqueue } = await import("@/src/queue/queue");
    const { processNextReporterJob } = await import("@/src/modules/agents/reporter/processJob");
    const { getArticleById, listArticleVersions } = await import("@/src/modules/articles/queries");

    const policeSource = createSource({ name: "Policja (dedup)", url: "https://example.com/policja-dedup.xml", type: "rss" });
    await fetchAndStoreSource(policeSource, async () => [
      {
        externalId: "lipowa-1",
        title: "Utrudnienia na ulicy Lipowej",
        link: "https://example.com/lipowa-1",
        summary: "Remont nawierzchni.",
        publishedAt: null,
      },
    ]);
    const [firstItem] = listRecentItemsForSource(policeSource.id, 1);
    enqueue({ type: "reporter_generate", data: { sourceItemId: firstItem.id } });
    expect(await processNextReporterJob()).toBe(true);

    const allArticlesBefore = Array.from({ length: 5 }, (_, i) => getArticleById(i + 1)).filter(Boolean);
    expect(allArticlesBefore).toHaveLength(1);
    const createdArticle = allArticlesBefore[0]!;

    const roadManagerSource = createSource({
      name: "Zarządca drogi (dedup)",
      url: "https://example.com/zarzadca-dedup.xml",
      type: "rss",
    });
    await fetchAndStoreSource(roadManagerSource, async () => [
      {
        externalId: "lipowa-2",
        title: "Utrudnienia na ulicy Lipowej z powodu remontu nawierzchni",
        link: "https://example.com/lipowa-2",
        summary:
          "Policja informuje o utrudnieniach drogowych na ulicy Lipowej — zarządca drogi podał termin zakończenia prac.",
        publishedAt: null,
      },
    ]);
    const [secondItem] = listRecentItemsForSource(roadManagerSource.id, 1);
    enqueue({ type: "reporter_generate", data: { sourceItemId: secondItem.id } });
    expect(await processNextReporterJob()).toBe(true);

    const allArticlesAfter = Array.from({ length: 5 }, (_, i) => getArticleById(i + 1)).filter(Boolean);
    expect(allArticlesAfter).toHaveLength(1); // nie powstał drugi artykuł o tym samym zdarzeniu

    const updatedArticle = getArticleById(createdArticle.id);
    expect(updatedArticle?.title).toBe("Utrudnienia na ulicy Lipowej z powodu remontu — zarządca podał termin zakończenia");

    const versions = listArticleVersions(createdArticle.id);
    expect(versions.length).toBeGreaterThanOrEqual(1);
    expect(versions[0].title).toBe("Utrudnienia na ulicy Lipowej z powodu remontu"); // poprzednia treść zachowana w historii
  });
});
