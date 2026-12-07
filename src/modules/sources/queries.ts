import { and, desc, eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { sources, sourceFetches, sourceItems } from "@/src/database/schema";

export function listSources() {
  return db.select().from(sources).orderBy(sources.name).all();
}

export function getSourceById(id: number) {
  return db.select().from(sources).where(eq(sources.id, id)).get();
}

export function listRecentFetches(limit = 30) {
  return db
    .select({
      id: sourceFetches.id,
      sourceId: sourceFetches.sourceId,
      sourceName: sources.name,
      status: sourceFetches.status,
      itemsFound: sourceFetches.itemsFound,
      newItems: sourceFetches.newItems,
      errorMessage: sourceFetches.errorMessage,
      startedAt: sourceFetches.startedAt,
      durationMs: sourceFetches.durationMs,
    })
    .from(sourceFetches)
    .innerJoin(sources, eq(sourceFetches.sourceId, sources.id))
    .orderBy(desc(sourceFetches.startedAt))
    .limit(limit)
    .all();
}

export function listFetchesForSource(sourceId: number, limit = 20) {
  return db
    .select()
    .from(sourceFetches)
    .where(eq(sourceFetches.sourceId, sourceId))
    .orderBy(desc(sourceFetches.startedAt))
    .limit(limit)
    .all();
}

export function listRecentItemsForSource(sourceId: number, limit = 20) {
  return db
    .select()
    .from(sourceItems)
    .where(eq(sourceItems.sourceId, sourceId))
    .orderBy(desc(sourceItems.fetchedAt))
    .limit(limit)
    .all();
}

export function getSourceItemById(id: number) {
  return db.select().from(sourceItems).where(eq(sourceItems.id, id)).get();
}

export function getItemByExternalId(sourceId: number, externalId: string) {
  return db
    .select()
    .from(sourceItems)
    .where(and(eq(sourceItems.sourceId, sourceId), eq(sourceItems.externalId, externalId)))
    .get();
}
