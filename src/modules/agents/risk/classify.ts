import type { RISK_LEVELS } from "@/src/database/schema";

export type RiskLevel = (typeof RISK_LEVELS)[number];

/**
 * Klasyfikacja ryzyka (prompt.md 4.3). Reguła bezpieczeństwa: w razie
 * niejednoznaczności wynik to "nieznane", które jest traktowane jak wysokie
 * ryzyko (wymaga człowieka) — nigdy "domyślnie niskie".
 *
 * Słowa wysokiego ryzyka mają priorytet nad słowami niskiego ryzyka: jeśli
 * tekst wspomina jednocześnie o wydarzeniu miejskim i o wypadku, całość
 * trafia do kontroli administratora.
 */

const HIGH_RISK_KEYWORDS = [
  "wypadek",
  "wypadku",
  "wypadkow",
  "kolizja",
  "kolizji",
  "pozar",
  "podpalenie",
  "przestepstwo",
  "przestepstwa",
  "kradziez",
  "napad",
  "napadu",
  "zabojstwo",
  "zabojstwa",
  "zabil",
  "zginal",
  "zginela",
  "smiertelny",
  "smiertelnym",
  "oskarzony",
  "oskarzona",
  "podejrzany",
  "podejrzana",
  "zatrzymany",
  "zatrzymana",
  "areszt",
  "gwalt",
  "pobicie",
  "pobity",
  "ranny",
  "ranni",
  "ofiara",
  "ofiary",
  "poszkodowany",
  "poszkodowani",
  "polityka",
  "polityczny",
  "radny",
  "radnego",
  "poseł",
  "posel",
  "wybory",
  "kontrowersj",
  "skandal",
  "afera",
  "doniesienia",
  "niepotwierdzon",
] as const;

const LOW_RISK_KEYWORDS = [
  "komunikat",
  "utrudnienia",
  "utrudnienie",
  "remont",
  "objazd",
  "objazdy",
  "harmonogram",
  "godziny otwarcia",
  "urzad",
  "urzedu",
  "urzad miasta",
  "wydarzenie",
  "festyn",
  "koncert",
  "wystawa",
  "pogoda",
  "temperatura",
  "prognoza",
  "nabor",
  "zapisy",
  "inwestycja",
  "inwestycje",
  "otwarcie",
  "modernizacja",
] as const;

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ł/g, "l");
}

function findMatches(normalizedText: string, keywords: readonly string[]): string[] {
  return keywords.filter((keyword) => normalizedText.includes(keyword));
}

export interface RiskClassificationResult {
  level: RiskLevel;
  reasoning: string;
  matchedKeywords: string[];
}

export function classifyArticleRisk(article: { title: string; lead: string; content: string }): RiskClassificationResult {
  const normalizedText = normalize(`${article.title} ${article.lead} ${article.content}`);

  const highMatches = findMatches(normalizedText, HIGH_RISK_KEYWORDS);
  if (highMatches.length > 0) {
    return {
      level: "wysokie",
      reasoning: `Wykryto słowa wskazujące na wysokie ryzyko: ${highMatches.join(", ")}.`,
      matchedKeywords: highMatches,
    };
  }

  const lowMatches = findMatches(normalizedText, LOW_RISK_KEYWORDS);
  if (lowMatches.length > 0) {
    return {
      level: "niskie",
      reasoning: `Wykryto słowa wskazujące na niskie ryzyko: ${lowMatches.join(", ")}.`,
      matchedKeywords: lowMatches,
    };
  }

  return {
    level: "nieznane",
    reasoning: "Brak jednoznacznych sygnałów ryzyka w treści — zgodnie z zasadą bezpieczeństwa materiał wymaga kontroli człowieka.",
    matchedKeywords: [],
  };
}
