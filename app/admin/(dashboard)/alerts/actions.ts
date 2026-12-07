"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/security/session";
import { z } from "zod";
import { ALERT_LEVELS } from "@/src/database/schema";
import { createAlert, revokeAlert } from "@/src/modules/alerts/mutations";

const alertInputSchema = z.object({
  title: z.string().trim().min(3, "Tytuł musi mieć co najmniej 3 znaki").max(200),
  content: z.string().trim().min(5, "Treść musi mieć co najmniej 5 znaków").max(2000),
  level: z.enum(ALERT_LEVELS),
  source: z.string().trim().min(2, "Źródło jest wymagane — alert musi mieć jawne pochodzenie").max(200),
  expiresAt: z.string().trim().min(1, "Data wygaśnięcia jest wymagana"),
});

export interface AlertFormState {
  error?: string;
}

export async function createAlertAction(_prevState: AlertFormState, formData: FormData): Promise<AlertFormState> {
  await requireSession();

  const parsed = alertInputSchema.safeParse({
    title: formData.get("title"),
    content: formData.get("content"),
    level: formData.get("level"),
    source: formData.get("source"),
    expiresAt: formData.get("expiresAt"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formularz zawiera błędy." };
  }

  createAlert(parsed.data);
  revalidatePath("/admin/alerts");
  revalidatePath("/");
  return {};
}

export async function revokeAlertAction(id: number) {
  await requireSession();
  revokeAlert(id);
  revalidatePath("/admin/alerts");
  revalidatePath("/");
}
