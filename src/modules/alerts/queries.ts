import { desc, eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { alerts } from "@/src/database/schema";

export function listActiveAlerts() {
  return db.select().from(alerts).where(eq(alerts.status, "aktywny")).orderBy(desc(alerts.publishedAt)).all();
}

export function listAlertHistory() {
  return db.select().from(alerts).orderBy(desc(alerts.publishedAt)).all();
}

export function getAlertById(id: number) {
  return db.select().from(alerts).where(eq(alerts.id, id)).get();
}
