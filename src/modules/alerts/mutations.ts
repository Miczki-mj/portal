import { and, eq, lte } from "drizzle-orm";
import { db } from "@/src/database/client";
import { alerts, ALERT_LEVELS } from "@/src/database/schema";

export interface CreateAlertInput {
  title: string;
  content: string;
  level: (typeof ALERT_LEVELS)[number];
  source: string;
  expiresAt: string;
  sourceId?: number | null;
}

export function createAlert(input: CreateAlertInput) {
  return db
    .insert(alerts)
    .values({
      title: input.title,
      content: input.content,
      level: input.level,
      source: input.source,
      expiresAt: input.expiresAt,
      sourceId: input.sourceId ?? null,
      status: "aktywny",
    })
    .returning()
    .get();
}

export function revokeAlert(id: number) {
  db.update(alerts).set({ status: "odwolany", revokedAt: new Date().toISOString() }).where(eq(alerts.id, id)).run();
}

/** Automatyczne wygaszanie nieaktualnych alertów (prompt.md pkt 11) — wołane co cykl workera. */
export function expireOutdatedAlerts(): number {
  const now = new Date().toISOString();
  const result = db
    .update(alerts)
    .set({ status: "wygasly" })
    .where(and(eq(alerts.status, "aktywny"), lte(alerts.expiresAt, now)))
    .run();

  return result.changes;
}
