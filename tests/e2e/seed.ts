import fs from "node:fs";
import {
  E2E_DB_PATH,
  E2E_ADMIN_LOGIN,
  E2E_ADMIN_PASSWORD,
  E2E_ARTICLE_TITLE,
  E2E_CATEGORY_NAME,
} from "./constants";

/**
 * Przygotowuje świeżą bazę testową dla smoke testów Playwright: migracja,
 * konto administratora, jedna kategoria i jeden opublikowany artykuł —
 * wystarczające do sprawdzenia, że logowanie, strona główna, widok artykułu
 * i wyszukiwarka faktycznie renderują te ścieżki (Etap X, pkt 6).
 *
 * Uruchamiane jako pierwszy krok `webServer.command` w `playwright.config.ts`
 * (nie jako `globalSetup`) — kolejność względem startu serwera deweloperskiego
 * nie jest gwarantowana przez `globalSetup`, więc migracja i seed muszą
 * zakończyć się przed uruchomieniem `next dev`.
 */
async function main() {
  for (const suffix of ["", "-wal", "-shm"]) {
    if (fs.existsSync(E2E_DB_PATH + suffix)) fs.rmSync(E2E_DB_PATH + suffix);
  }

  const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
  const { db, sqlite } = await import("../../src/database/client");
  migrate(db, { migrationsFolder: "./src/database/migrations" });

  const { users, categories, articles } = await import("../../src/database/schema");
  const { hashPassword } = await import("../../src/security/password");
  const { slugify } = await import("../../src/shared/validation/article");

  db.insert(users)
    .values({ login: E2E_ADMIN_LOGIN, passwordHash: await hashPassword(E2E_ADMIN_PASSWORD) })
    .run();

  const categorySlug = slugify(E2E_CATEGORY_NAME);
  const category = db
    .insert(categories)
    .values({ name: E2E_CATEGORY_NAME, slug: categorySlug })
    .returning()
    .get();

  db.insert(articles)
    .values({
      title: E2E_ARTICLE_TITLE,
      lead: "Lead artykułu testowego wykorzystywanego przez smoke testy Playwright.",
      content: "<p>Treść artykułu testowego wykorzystywanego przez smoke testy Playwright.</p>",
      slug: slugify(E2E_ARTICLE_TITLE),
      categoryId: category.id,
      status: "opublikowane",
      authorLabel: "Opracowanie wlasne",
      isTestData: true,
      publishedAt: new Date().toISOString(),
    })
    .run();

  sqlite.close();
}

main();
