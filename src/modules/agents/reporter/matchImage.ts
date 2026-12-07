import { listMediaForMatching } from "@/src/modules/media/queries";
import { jaccardSimilarity, tokenize } from "@/src/modules/agents/dedup/similarity";

const IMAGE_MATCH_THRESHOLD = 0.3;

/**
 * Reporter AI proponuje zdjęcie TYLKO z istniejącej biblioteki (archiwum
 * redakcji — pierwsze w "kolejności pozyskiwania zdjęć" z prompt.md).
 * Nigdy nie pobiera zdjęć z internetu automatycznie — brak dopasowania
 * oznacza po prostu artykuł bez zdjęcia głównego, do ręcznego uzupełnienia
 * przez administratora.
 */
export function findMatchingMediaId(suggestedImageQuery: string): number | null {
  const queryTokens = tokenize(suggestedImageQuery);
  if (queryTokens.size === 0) return null;

  const candidates = listMediaForMatching();

  let best: { id: number; score: number } | null = null;

  for (const candidate of candidates) {
    const candidateTokens = tokenize(`${candidate.caption ?? ""} ${candidate.altText} ${candidate.tagNames.join(" ")}`);
    const score = jaccardSimilarity(queryTokens, candidateTokens);

    if (score >= IMAGE_MATCH_THRESHOLD && (!best || score > best.score)) {
      best = { id: candidate.id, score };
    }
  }

  return best?.id ?? null;
}
