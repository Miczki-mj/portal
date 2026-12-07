import { listRecentArticlesForDedup } from "@/src/modules/articles/queries";

const STOPWORDS = new Set([
  "i", "w", "na", "z", "do", "o", "dla", "sie", "się", "jest", "oraz", "po", "za", "ze", "od", "to", "nie", "jak",
]);

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l");
}

export function tokenize(text: string): Set<string> {
  const normalized = normalize(text);
  const words = normalized.split(/[^a-z0-9]+/).filter((w) => w.length > 2 && !STOPWORDS.has(w));
  return new Set(words);
}

export function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;

  let intersection = 0;
  for (const token of a) {
    if (b.has(token)) intersection += 1;
  }

  const union = a.size + b.size - intersection;
  return union === 0 ? 0 : intersection / union;
}

export interface SimilarArticleMatch {
  articleId: number;
  score: number;
}

const SIMILARITY_THRESHOLD = 0.4;

/**
 * Analiza podobieństwa (prompt.md pkt 6 / Etap V): porównuje nowy element
 * źródła z artykułami utworzonymi w ostatnich dniach, żeby rozpoznać, że
 * dotyczą tego samego zdarzenia (np. komunikat policji i informacja urzędu
 * o tych samych utrudnieniach). Metryka Jaccarda na tokenach tytułu +
 * streszczenia — prosta i deterministyczna; pełna analiza semantyczna
 * (embeddingi) może zastąpić to później bez zmiany interfejsu.
 */
export function findSimilarArticle(sourceItem: { title: string; summary: string | null }): SimilarArticleMatch | null {
  const candidateTokens = tokenize(`${sourceItem.title} ${sourceItem.summary ?? ""}`);
  const candidates = listRecentArticlesForDedup();

  let best: SimilarArticleMatch | null = null;

  for (const article of candidates) {
    const articleTokens = tokenize(`${article.title} ${article.lead}`);
    const score = jaccardSimilarity(candidateTokens, articleTokens);

    if (score >= SIMILARITY_THRESHOLD && (!best || score > best.score)) {
      best = { articleId: article.id, score };
    }
  }

  return best;
}
