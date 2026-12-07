import { eq, sql } from "drizzle-orm";
import { db } from "@/src/database/client";
import { sources, sourceFetches, sourceItems } from "@/src/database/schema";
import { hashContent } from "./hash";
import { getItemByExternalId } from "./queries";
import type { FetchedItem } from "./fetchers/types";
import { createNotification } from "@/src/modules/notifications/mutations";

export type SourceRow = typeof sources.$inferSelect;

export interface FetchCycleSummary {
  sourceId: number;
  status: "sukces" | "blad" | "brak_zmian";
  itemsFound: number;
  newItems: number;
  errorMessage: string | null;
  durationMs: number;
}

export async function fetchAndStoreSource(
  source: SourceRow,
  fetchFn: (url: string) => Promise<FetchedItem[]>
): Promise<FetchCycleSummary> {
  const startedAt = Date.now();

  try {
    const items = await fetchFn(source.url);
    let newItems = 0;

    for (const item of items) {
      const contentHash = hashContent([item.title, item.summary, item.link]);
      const existing = getItemByExternalId(source.id, item.externalId);

      if (!existing) {
        db.insert(sourceItems)
          .values({
            sourceId: source.id,
            externalId: item.externalId,
            title: item.title,
            link: item.link,
            summary: item.summary,
            contentHash,
            publishedAt: item.publishedAt,
          })
          .run();
        newItems++;
      } else if (existing.contentHash !== contentHash) {
        db.update(sourceItems)
          .set({
            title: item.title,
            link: item.link,
            summary: item.summary,
            contentHash,
            publishedAt: item.publishedAt,
            fetchedAt: sql`(current_timestamp)`,
          })
          .where(eq(sourceItems.id, existing.id))
          .run();
        newItems++;
      }
    }

    const status: FetchCycleSummary["status"] = newItems > 0 ? "sukces" : "brak_zmian";
    const durationMs = Date.now() - startedAt;

    db.insert(sourceFetches)
      .values({
        sourceId: source.id,
        status,
        itemsFound: items.length,
        newItems,
        durationMs,
      })
      .run();

    db.update(sources)
      .set({
        lastFetchedAt: sql`(current_timestamp)`,
        lastSuccessAt: sql`(current_timestamp)`,
        consecutiveErrors: 0,
      })
      .where(eq(sources.id, source.id))
      .run();

    return { sourceId: source.id, status, itemsFound: items.length, newItems, errorMessage: null, durationMs };
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    const errorMessage = err instanceof Error ? err.message : "Nieznany błąd pobierania";

    db.insert(sourceFetches)
      .values({
        sourceId: source.id,
        status: "blad",
        itemsFound: 0,
        newItems: 0,
        errorMessage,
        durationMs,
      })
      .run();

    db.update(sources)
      .set({
        lastFetchedAt: sql`(current_timestamp)`,
        consecutiveErrors: sql`${sources.consecutiveErrors} + 1`,
      })
      .where(eq(sources.id, source.id))
      .run();

    // Powiadomienie tylko od trzeciego błędu pod rząd — jednorazowe przejściowe
    // niedostępności nie powinny zalewać administratora alertami.
    if (source.consecutiveErrors + 1 >= 3) {
      createNotification({
        type: "problem_zrodla",
        title: `Problem ze źródłem: ${source.name}`,
        message: errorMessage,
        link: "/admin/sources",
      });
    }

    return { sourceId: source.id, status: "blad", itemsFound: 0, newItems: 0, errorMessage, durationMs };
  }
}
