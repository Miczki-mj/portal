/**
 * Obsługa sprzecznych informacji (prompt.md pkt 6, Etap V). Ograniczona do
 * najbardziej czułego przypadku ze specyfikacji — liczby ofiar/rannych/
 * zabitych różniące się między wersjami tego samego artykułu. Przy takiej
 * sprzeczności Redaktor zawsze kieruje materiał do administratora,
 * niezależnie od wyniku klasyfikacji ryzyka.
 */

const CASUALTY_PATTERN = /(\d+)\s+(os[oó]b\w*|rann\w*|ofiar\w*|zabit\w*|zgin\w*|poszkodowan\w*)/gi;

function extractCasualtyCounts(text: string): Set<string> {
  const matches = text.matchAll(CASUALTY_PATTERN);
  const counts = new Set<string>();
  for (const match of matches) {
    counts.add(match[1]);
  }
  return counts;
}

export interface ContradictionResult {
  hasContradiction: boolean;
  details: string;
}

export function detectCasualtyContradiction(previousContent: string, newContent: string): ContradictionResult {
  const previousCounts = extractCasualtyCounts(previousContent);
  const newCounts = extractCasualtyCounts(newContent);

  if (previousCounts.size === 0 || newCounts.size === 0) {
    return { hasContradiction: false, details: "" };
  }

  const setsAreEqual =
    previousCounts.size === newCounts.size && [...previousCounts].every((c) => newCounts.has(c));

  if (setsAreEqual) {
    return { hasContradiction: false, details: "" };
  }

  return {
    hasContradiction: true,
    details: `Liczby dotyczące ofiar/rannych różnią się między wersjami (poprzednio: ${[...previousCounts].join(", ")}; teraz: ${[...newCounts].join(", ")}).`,
  };
}
