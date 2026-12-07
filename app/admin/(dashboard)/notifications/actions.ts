"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/security/session";
import { markNotificationAsRead, markAllNotificationsAsRead } from "@/src/modules/notifications/mutations";

export async function markNotificationAsReadAction(id: number) {
  await requireSession();
  markNotificationAsRead(id);
  revalidatePath("/admin/notifications");
  revalidatePath("/admin");
}

export async function markAllNotificationsAsReadAction() {
  await requireSession();
  markAllNotificationsAsRead();
  revalidatePath("/admin/notifications");
  revalidatePath("/admin");
}
