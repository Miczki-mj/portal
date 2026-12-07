import { eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { events } from "@/src/database/schema";
import type { EventInput } from "@/src/shared/validation/event";

export function createEvent(input: EventInput, sourceId?: number | null) {
  return db
    .insert(events)
    .values({
      title: input.title,
      description: input.description,
      startsAt: input.startsAt,
      endsAt: input.endsAt || null,
      location: input.location,
      organizer: input.organizer || null,
      sourceUrl: input.sourceUrl || null,
      sourceId: sourceId ?? null,
      status: input.status ?? "oczekuje",
    })
    .returning()
    .get();
}

/**
 * Wydarzenie od zatwierdzonego, oficjalnego źródła (`sources.autoApproveEvents`)
 * trafia do kalendarza od razu jako zatwierdzone; wszystkie inne (w tym
 * ręcznie dodane) wymagają akceptacji administratora (prompt.md pkt 10).
 */
export function createEventFromSource(
  input: Omit<EventInput, "status">,
  sourceId: number,
  autoApprove: boolean
) {
  return createEvent({ ...input, status: autoApprove ? "zatwierdzone" : "oczekuje" }, sourceId);
}

export function setEventStatus(eventId: number, status: "zatwierdzone" | "odrzucone") {
  db.update(events).set({ status }).where(eq(events.id, eventId)).run();
}

export function deleteEvent(eventId: number) {
  db.delete(events).where(eq(events.id, eventId)).run();
}
