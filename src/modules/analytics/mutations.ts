import { db } from "@/src/database/client";
import { analyticsEvents } from "@/src/database/schema";

/**
 * Własny lokalny system analityczny (prompt.md pkt 19). Zapisuje tylko
 * zagregowalne liczby: typ zdarzenia, powiązany artykuł/kategoria/reklama,
 * anonimowy `sessionId` (losowy, krótkotrwały — nigdy nie wiązany z
 * kontem) i domenę źródła ruchu (nigdy pełny URL z parametrami).
 */
export function recordPageView(input: { articleId: number; categoryId: number | null; sessionId: string; trafficSource: string }) {
  db.insert(analyticsEvents)
    .values({
      eventType: "page_view",
      articleId: input.articleId,
      categoryId: input.categoryId,
      sessionId: input.sessionId,
      trafficSource: input.trafficSource,
    })
    .run();
}

export function recordReadTime(input: { articleId: number; sessionId: string; seconds: number }) {
  db.insert(analyticsEvents)
    .values({
      eventType: "read_time",
      articleId: input.articleId,
      sessionId: input.sessionId,
      value: Math.round(input.seconds),
    })
    .run();
}
