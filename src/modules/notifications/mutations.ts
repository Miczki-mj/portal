import { eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { notifications, NOTIFICATION_TYPES } from "@/src/database/schema";

export interface CreateNotificationInput {
  type: (typeof NOTIFICATION_TYPES)[number];
  title: string;
  message: string;
  link?: string | null;
}

/** Powiadomienia wyłącznie wewnątrz CMS (prompt.md pkt 13) — nigdy e-mail/push/SMS. */
export function createNotification(input: CreateNotificationInput) {
  return db
    .insert(notifications)
    .values({ type: input.type, title: input.title, message: input.message, link: input.link ?? null })
    .returning()
    .get();
}

export function markNotificationAsRead(id: number) {
  db.update(notifications).set({ isRead: true }).where(eq(notifications.id, id)).run();
}

export function markAllNotificationsAsRead() {
  db.update(notifications).set({ isRead: true }).where(eq(notifications.isRead, false)).run();
}
