import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-analytics.sqlite";
let closeDb: () => void;

describe("Analityka (integracyjny)", () => {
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

  it("liczy popularność artykułów i unikalne sesje z wyświetleń stron", async () => {
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { recordPageView } = await import("@/src/modules/analytics/mutations");
    const { listPopularArticles, countDistinctSessions } = await import("@/src/modules/analytics/queries");

    const article = createAgentArticle({
      title: "Artykuł testowy do analityki",
      lead: "Lead.",
      content: "Treść.",
      authorLabel: "Opracowanie wlasne",
    });

    recordPageView({ articleId: article.id, categoryId: null, sessionId: "sesja-1", trafficSource: "google.com" });
    recordPageView({ articleId: article.id, categoryId: null, sessionId: "sesja-1", trafficSource: "google.com" });
    recordPageView({ articleId: article.id, categoryId: null, sessionId: "sesja-2", trafficSource: "bezpośrednie" });

    const popular = listPopularArticles();
    expect(popular.find((a) => a.articleId === article.id)?.views).toBe(3);
    expect(countDistinctSessions()).toBe(2);
  });

  it("liczy średni czas czytania z zapisanych zdarzeń read_time", async () => {
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { recordReadTime } = await import("@/src/modules/analytics/mutations");
    const { getAverageReadTimeSeconds } = await import("@/src/modules/analytics/queries");

    const article = createAgentArticle({
      title: "Artykuł do pomiaru czasu czytania",
      lead: "Lead.",
      content: "Treść.",
      authorLabel: "Opracowanie wlasne",
    });

    recordReadTime({ articleId: article.id, sessionId: "sesja-3", seconds: 40 });
    recordReadTime({ articleId: article.id, sessionId: "sesja-4", seconds: 60 });

    const avg = getAverageReadTimeSeconds();
    expect(avg).not.toBeNull();
    expect(avg).toBeGreaterThanOrEqual(40);
  });

  it("liczy efektywność agentów AI z agent_runs", async () => {
    const { recordAgentRun } = await import("@/src/modules/agents/shared/agentRuns");
    const { getAgentEfficiency } = await import("@/src/modules/analytics/queries");

    recordAgentRun({ agentType: "reporter", status: "sukces", durationMs: 1000 });
    recordAgentRun({ agentType: "reporter", status: "blad", durationMs: 500 });

    const efficiency = getAgentEfficiency();
    const reporterStats = efficiency.find((e) => e.agentType === "reporter");
    expect(reporterStats?.total).toBe(2);
    expect(reporterStats?.successRate).toBeCloseTo(0.5);
  });
});
