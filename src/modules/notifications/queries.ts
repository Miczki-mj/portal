import { asc, count, desc, eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { notifications } from "@/src/database/schema";

export function listNotifications(limit = 50) {
  return db.select().from(notifications).orderBy(asc(notifications.isRead), desc(notifications.createdAt)).limit(limit).all();
}

export function countUnreadNotifications(): number {
  const row = db.select({ c: count() }).from(notifications).where(eq(notifications.isRead, false)).get();
  return row?.c ?? 0;
}
