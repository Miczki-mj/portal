import { eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { sources, sourceItems } from "@/src/database/schema";
import type { SourceInput } from "@/src/shared/validation/source";

export function createSource(input: Omit<SourceInput, "status"> & { status?: SourceInput["status"] }) {
  return db
    .insert(sources)
    .values({
      name: input.name,
      url: input.url,
      type: input.type,
      status: input.status ?? "aktywne",
      description: input.description || null,
    })
    .returning()
    .get();
}

export function setSourceStatus(sourceId: number, status: "aktywne" | "wstrzymane" | "oczekuje_na_akceptacje") {
  db.update(sources).set({ status }).where(eq(sources.id, sourceId)).run();
}

export function deleteSource(sourceId: number) {
  db.delete(sources).where(eq(sources.id, sourceId)).run();
}

/** Flagi "zatwierdzone oficjalne źródło" dla automatycznej publikacji wydarzeń/alertów (Etap VII). */
export function setSourceAutoApproveEvents(sourceId: number, autoApproveEvents: boolean) {
  db.update(sources).set({ autoApproveEvents }).where(eq(sources.id, sourceId)).run();
}

export function setSourceIsCrisisSource(sourceId: number, isCrisisSource: boolean) {
  db.update(sources).set({ isCrisisSource }).where(eq(sources.id, sourceId)).run();
}

export function markSourceItemProcessed(sourceItemId: number) {
  db.update(sourceItems)
    .set({ processedAt: new Date().toISOString() })
    .where(eq(sourceItems.id, sourceItemId))
    .run();
}
