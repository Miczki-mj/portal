import { and, asc, desc, eq, gte } from "drizzle-orm";
import { db } from "@/src/database/client";
import { events } from "@/src/database/schema";

export function listEventsForModeration() {
  return db.select().from(events).orderBy(desc(events.createdAt)).all();
}

export function getEventById(id: number) {
  return db.select().from(events).where(eq(events.id, id)).get();
}

/** Nadchodzące, zatwierdzone wydarzenia — widok listy i kalendarz na portalu. */
export function listUpcomingApprovedEvents() {
  const now = new Date().toISOString();
  return db
    .select()
    .from(events)
    .where(and(eq(events.status, "zatwierdzone"), gte(events.startsAt, now)))
    .orderBy(asc(events.startsAt))
    .all();
}

export function listApprovedEventsInRange(fromIso: string, toIso: string) {
  return db
    .select()
    .from(events)
    .where(and(eq(events.status, "zatwierdzone"), gte(events.startsAt, fromIso)))
    .orderBy(asc(events.startsAt))
    .all()
    .filter((e) => e.startsAt <= toIso);
}
