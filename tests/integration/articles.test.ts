import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-articles.sqlite";
let closeDb: () => void;
let testUserId: number;

describe("moduł artykułów (integracyjny)", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db, sqlite } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });
    closeDb = () => sqlite.close();

    const { users, categories } = await import("@/src/database/schema");
    const { hashPassword } = await import("@/src/security/password");
    const user = db
      .insert(users)
      .values({ login: "redaktor", passwordHash: await hashPassword("Haslo12345") })
      .returning()
      .get();
    testUserId = user.id;

    db.insert(categories).values({ name: "Testowa kategoria", slug: "testowa-kategoria" }).run();
  });

  afterAll(() => {
    closeDb();
    const full = path.resolve(process.cwd(), TEST_DB_PATH);
    for (const suffix of ["", "-wal", "-shm"]) {
      if (fs.existsSync(full + suffix)) fs.rmSync(full + suffix);
    }
  });

  it("tworzy artykul ze statusem 'nowe' i zapisuje wersje startowa", async () => {
    const { createArticle } = await import("@/src/modules/articles/mutations");
    const { listArticleVersions } = await import("@/src/modules/articles/queries");

    const article = createArticle(
      {
        title: "Artykul testowy integracyjny",
        lead: "Wystarczajaco dlugi lead testowy do walidacji.",
        content: "Trzesc artykulu testowego o dlugosci wiekszej niz dwadziescia znakow.",
        slug: "artykul-testowy-integracyjny",
        status: "nowe",
        authorLabel: "Redakcja Projekt BB",
        tagNames: ["lokalne", "test"],
      } as never,
      testUserId
    );

    expect(article.status).toBe("nowe");
    expect(article.publishedAt).toBeNull();

    const versions = listArticleVersions(article.id);
    expect(versions).toHaveLength(1);
  });

  it("ustawia publishedAt przy przejsciu na status 'opublikowane'", async () => {
    const { createArticle, updateArticle } = await import("@/src/modules/articles/mutations");

    const article = createArticle(
      {
        title: "Artykul do publikacji",
        lead: "Wystarczajaco dlugi lead testowy do walidacji.",
        content: "Trzesc artykulu testowego o dlugosci wiekszej niz dwadziescia znakow.",
        slug: "artykul-do-publikacji",
        status: "nowe",
        authorLabel: "Redakcja Projekt BB",
        tagNames: [],
      } as never,
      testUserId
    );

    expect(article.publishedAt).toBeNull();

    const published = updateArticle(
      article.id,
      {
        title: article.title,
        lead: article.lead,
        content: article.content,
        slug: article.slug,
        status: "opublikowane",
        authorLabel: "Redakcja Projekt BB",
        tagNames: [],
      } as never,
      testUserId
    );

    expect(published.status).toBe("opublikowane");
    expect(published.publishedAt).not.toBeNull();
  });

  it("przywraca poprzednia wersje artykulu", async () => {
    const { createArticle, updateArticle, restoreArticleVersion } = await import(
      "@/src/modules/articles/mutations"
    );
    const { getArticleById, listArticleVersions } = await import("@/src/modules/articles/queries");

    const article = createArticle(
      {
        title: "Tytul pierwotny",
        lead: "Wystarczajaco dlugi lead testowy do walidacji.",
        content: "Trzesc pierwotna artykulu testowego dluzsza niz dwadziescia znakow.",
        slug: "tytul-pierwotny",
        status: "nowe",
        authorLabel: "Redakcja Projekt BB",
        tagNames: [],
      } as never,
      testUserId
    );

    updateArticle(
      article.id,
      {
        title: "Tytul zmieniony",
        lead: "Wystarczajaco dlugi lead testowy do walidacji.",
        content: "Trzesc zmieniona artykulu testowego dluzsza niz dwadziescia znakow.",
        slug: "tytul-pierwotny",
        status: "nowe",
        authorLabel: "Redakcja Projekt BB",
        tagNames: [],
      } as never,
      testUserId
    );

    const versions = listArticleVersions(article.id);
    expect(versions.length).toBeGreaterThanOrEqual(2);
    const firstVersion = versions[versions.length - 1];

    restoreArticleVersion(article.id, firstVersion.id, testUserId);

    const restored = getArticleById(article.id);
    expect(restored?.title).toBe("Tytul pierwotny");
  });
});
