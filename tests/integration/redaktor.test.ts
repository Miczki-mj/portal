import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-redaktor.sqlite";
let closeDb: () => void;

describe("Redaktor Naczelny AI (integracyjny)", () => {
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

  it("artykuł niskiego ryzyka jest publikowany automatycznie", async () => {
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { reviewArticle } = await import("@/src/modules/agents/redaktor/review");
    const { getArticleById } = await import("@/src/modules/articles/queries");

    const article = createAgentArticle({
      title: "Komunikat o objazdach w centrum",
      lead: "Urząd miasta informuje o utrudnieniach drogowych.",
      content: "Od poniedziałku trwa remont ulicy, wprowadzono objazdy zgodnie z harmonogramem robót.",
      authorLabel: "Opracowanie wlasne",
    });

    const result = await reviewArticle(article.id);
    expect(result.decision).toBe("akceptacja");
    expect(result.riskLevel).toBe("niskie");

    const updated = getArticleById(article.id);
    expect(updated?.status).toBe("opublikowane");
    expect(updated?.publishedAt).not.toBeNull();
    expect(updated?.requiresAdminApproval).toBe(false);
  });

  it("artykuł wysokiego ryzyka trafia do administratora, nigdy nie publikuje się automatycznie", async () => {
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { reviewArticle } = await import("@/src/modules/agents/redaktor/review");
    const { getArticleById } = await import("@/src/modules/articles/queries");

    const article = createAgentArticle({
      title: "Wypadek na obwodnicy miasta",
      lead: "Doszło do kolizji dwóch pojazdów ciężarowych.",
      content: "W wyniku wypadku jedna osoba jest ranna, na miejscu pracuje policja.",
      authorLabel: "Opracowanie wlasne",
    });

    const result = await reviewArticle(article.id);
    expect(result.decision).toBe("do_administratora");
    expect(result.riskLevel).toBe("wysokie");

    const updated = getArticleById(article.id);
    expect(updated?.status).toBe("oczekuje_na_administratora");
    expect(updated?.publishedAt).toBeNull();
    expect(updated?.requiresAdminApproval).toBe(true);
  });

  it("odrzuca artykuł będący duplikatem istniejącego tytułu", async () => {
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { reviewArticle } = await import("@/src/modules/agents/redaktor/review");
    const { getArticleById } = await import("@/src/modules/articles/queries");

    const original = createAgentArticle({
      title: "Nowa kawiarnia w centrum",
      lead: "W mieście otworzył się nowy lokal.",
      content: "Zapraszamy do odwiedzenia nowej kawiarni przy rynku.",
      authorLabel: "Opracowanie wlasne",
    });
    await reviewArticle(original.id);

    const duplicate = createAgentArticle({
      title: "Nowa kawiarnia w centrum",
      lead: "Inny opis tego samego otwarcia.",
      content: "Treść napisana ponownie przez Reportera na podstawie innego źródła.",
      authorLabel: "Opracowanie wlasne",
    });

    const result = await reviewArticle(duplicate.id);
    expect(result.decision).toBe("odrzucenie");

    const updated = getArticleById(duplicate.id);
    expect(updated?.status).toBe("odrzucone");
  });

  it("zadanie redaktor_review przechodzi przez kolejkę", async () => {
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { enqueue } = await import("@/src/queue/queue");
    const { processNextRedaktorJob } = await import("@/src/modules/agents/redaktor/processJob");
    const { getArticleById } = await import("@/src/modules/articles/queries");

    const article = createAgentArticle({
      title: "Harmonogram wywozu odpadów na grudzień",
      lead: "Urząd miasta publikuje harmonogram.",
      content: "Zgodnie z komunikatem urzędu wywóz odpadów odbędzie się według nowego harmonogramu.",
      authorLabel: "Opracowanie wlasne",
    });

    enqueue({ type: "redaktor_review", data: { articleId: article.id } });
    const handled = await processNextRedaktorJob();
    expect(handled).toBe(true);

    const updated = getArticleById(article.id);
    expect(updated?.status).toBe("opublikowane");
  });
});
