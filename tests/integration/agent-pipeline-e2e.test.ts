import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-agent-pipeline-e2e.sqlite";
let closeDb: () => void;
let providerCredentialRef: string | null = null;

/**
 * Krok 4.6: test end-to-end całego Etapu IV, od elementu źródła przez
 * Reportera i Redaktora do końcowego statusu artykułu — zgodnie z warunkiem
 * odbioru z prompt.md: "system tworzy artykuł, poddaje go kontroli i
 * prawidłowo kieruje do publikacji lub akceptacji".
 */
const draftMock = vi.fn();

vi.mock("@/src/providers/gemini", () => ({
  generateArticleDraft: (...args: unknown[]) => draftMock(...args),
}));

describe("Pełny przepływ agentów AI (end-to-end)", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db, sqlite } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });
    closeDb = () => sqlite.close();

    const { createProvider, setProviderStatus } = await import("@/src/providers/registry");
    const provider = createProvider({ name: "Gemini e2e", type: "gemini", apiKey: "test-key-e2e", isPaid: false });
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

  async function runPipelineOnce() {
    const { processNextReporterJob } = await import("@/src/modules/agents/reporter/processJob");
    const { processNextRedaktorJob } = await import("@/src/modules/agents/redaktor/processJob");

    const handledReporter = await processNextReporterJob();
    expect(handledReporter).toBe(true);

    const handledRedaktor = await processNextRedaktorJob();
    expect(handledRedaktor).toBe(true);
  }

  it("niskie ryzyko: source_item -> Reporter -> Redaktor -> opublikowane automatycznie", async () => {
    draftMock.mockResolvedValueOnce({
      draft: {
        title: "Harmonogram prac remontowych na ulicy Głównej",
        lead: "Urząd miasta publikuje harmonogram prac remontowych.",
        content: "Zgodnie z komunikatem urzędu od poniedziałku trwa remont, wprowadzono objazdy zgodnie z harmonogramem.",
        seoTitle: "Harmonogram remontu - Projekt BB",
        metaDescription: "Informacja o pracach remontowych na ulicy Głównej.",
        keywords: "remont, objazdy",
        tagNames: ["drogi"],
        suggestedImageQuery: "road repair",
        facebookPost: "Uwaga, remont ulicy Głównej!",
      },
      estimatedTokens: 50,
    });

    const { createSource } = await import("@/src/modules/sources/mutations");
    const { fetchAndStoreSource } = await import("@/src/modules/sources/runFetchCycle");
    const { listRecentItemsForSource } = await import("@/src/modules/sources/queries");
    const { enqueue } = await import("@/src/queue/queue");
    const { getArticleById } = await import("@/src/modules/articles/queries");

    const source = createSource({ name: "Urząd Miasta (e2e)", url: "https://example.com/um-e2e.xml", type: "rss" });
    await fetchAndStoreSource(source, async () => [
      { externalId: "niskie-1", title: "Komunikat remontowy", link: "https://example.com/remont", summary: "Remont ulicy.", publishedAt: null },
    ]);

    const [item] = listRecentItemsForSource(source.id, 1);
    enqueue({ type: "reporter_generate", data: { sourceItemId: item.id } });

    await runPipelineOnce();

    const articles = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((id) => getArticleById(id)).filter(Boolean);
    const created = articles.find((a) => a?.title === "Harmonogram prac remontowych na ulicy Głównej");

    expect(created?.status).toBe("opublikowane");
    expect(created?.aiGenerated).toBe(true);
    expect(created?.riskLevel).toBe("niskie");
    expect(created?.requiresAdminApproval).toBe(false);
  });

  it("wysokie ryzyko: source_item -> Reporter -> Redaktor -> oczekuje na administratora, nigdy auto-publikacja", async () => {
    draftMock.mockResolvedValueOnce({
      draft: {
        title: "Wypadek na ulicy Dworcowej",
        lead: "Doszło do kolizji dwóch pojazdów.",
        content: "W wyniku wypadku jedna osoba jest ranna, na miejscu pracuje policja.",
        seoTitle: "Wypadek na Dworcowej - Projekt BB",
        metaDescription: "Informacja o wypadku na ulicy Dworcowej.",
        keywords: "wypadek, policja",
        tagNames: ["wypadki"],
        suggestedImageQuery: "car accident",
        facebookPost: "Wypadek na ulicy Dworcowej — utrudnienia w ruchu.",
      },
      estimatedTokens: 50,
    });

    const { createSource } = await import("@/src/modules/sources/mutations");
    const { fetchAndStoreSource } = await import("@/src/modules/sources/runFetchCycle");
    const { listRecentItemsForSource } = await import("@/src/modules/sources/queries");
    const { enqueue } = await import("@/src/queue/queue");
    const { getArticleById } = await import("@/src/modules/articles/queries");
    const { listArticlesAwaitingAdmin } = await import("@/src/modules/agents/shared/queries");

    const source = createSource({ name: "Policja (e2e)", url: "https://example.com/policja-e2e.xml", type: "rss" });
    await fetchAndStoreSource(source, async () => [
      { externalId: "wysokie-1", title: "Komunikat o wypadku", link: "https://example.com/wypadek", summary: "Wypadek na drodze.", publishedAt: null },
    ]);

    const [item] = listRecentItemsForSource(source.id, 1);
    enqueue({ type: "reporter_generate", data: { sourceItemId: item.id } });

    await runPipelineOnce();

    const articles = Array.from({ length: 10 }, (_, i) => getArticleById(i + 1)).filter(Boolean);
    const created = articles.find((a) => a?.title === "Wypadek na ulicy Dworcowej");

    expect(created?.status).toBe("oczekuje_na_administratora");
    expect(created?.riskLevel).toBe("wysokie");
    expect(created?.requiresAdminApproval).toBe(true);
    expect(created?.publishedAt).toBeNull();

    const awaiting = listArticlesAwaitingAdmin();
    expect(awaiting.some((a) => a.id === created?.id)).toBe(true);
  });
});
