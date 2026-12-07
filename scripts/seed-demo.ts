import { db, sqlite } from "@/src/database/client";
import { categories, articles } from "@/src/database/schema";
import { slugify } from "@/src/shared/validation/article";
import { eq } from "drizzle-orm";

const CATEGORY_NAMES = [
  "Wiadomości lokalne",
  "Wypadki i zdarzenia",
  "Policja",
  "Samorząd i polityka lokalna",
  "Sport",
  "Kultura",
  "Wydarzenia",
  "Inwestycje i gospodarka",
  "Komunikacja i drogi",
  "Edukacja",
  "Zdrowie",
  "Pogoda",
  "Ogłoszenia",
  "Informacje dla mieszkańców",
];

function ensureCategories() {
  const ids: Record<string, number> = {};
  for (const name of CATEGORY_NAMES) {
    const slug = slugify(name);
    let row = db.select().from(categories).where(eq(categories.slug, slug)).get();
    if (!row) {
      row = db.insert(categories).values({ name, slug }).returning().get();
      console.log(`Utworzono kategorię: ${name}`);
    }
    ids[name] = row.id;
  }
  return ids;
}

function ensureDemoArticle(
  title: string,
  lead: string,
  content: string,
  categoryId: number,
  status: "opublikowane" | "nowe" = "opublikowane"
) {
  const slug = slugify(title);
  const existing = db.select().from(articles).where(eq(articles.slug, slug)).get();
  if (existing) return;

  db.insert(articles)
    .values({
      title,
      lead,
      content: `<p>${content}</p>`,
      slug,
      categoryId,
      status,
      authorLabel: "Opracowanie wlasne",
      isTestData: true,
      publishedAt: status === "opublikowane" ? new Date().toISOString() : null,
    })
    .run();
  console.log(`Utworzono artykuł testowy: ${title}`);
}

function main() {
  const categoryIds = ensureCategories();

  ensureDemoArticle(
    "Testowy artykul powitalny Projektu BB",
    "To jest materiał demonstracyjny oznaczony jako testowy, wykorzystywany w trakcie budowy portalu.",
    "Ten artykuł zostal utworzony automatycznie jako dane demonstracyjne Etapu II. Nie przedstawia prawdziwego zdarzenia.",
    categoryIds["Informacje dla mieszkańców"]
  );

  ensureDemoArticle(
    "Przykladowe ogloszenie o utrudnieniach drogowych (dane testowe)",
    "Materiał demonstracyjny prezentujący wyglad artykulu z kategorii Komunikacja i drogi.",
    "To jest przykladowa trzesc wygenerowana w celach testowych, nie dotyczaca rzeczywistego zdarzenia.",
    categoryIds["Komunikacja i drogi"]
  );

  ensureDemoArticle(
    "Szkic artykulu w opracowaniu (dane testowe)",
    "Przyklad materialu znajdujacego sie w kolejce redakcyjnej, status: nowe.",
    "Ten artykul demonstruje widok kolejki Kanban przed publikacja.",
    categoryIds["Wiadomości lokalne"],
    "nowe"
  );

  sqlite.close();
}

main();
