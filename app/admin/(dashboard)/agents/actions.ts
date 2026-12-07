"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/security/session";
import { logAdminAction } from "@/src/security/auditLog";
import { createProvider, setProviderStatus } from "@/src/providers/registry";
import { db } from "@/src/database/client";
import { providers } from "@/src/database/schema";
import { eq } from "drizzle-orm";

export interface ProviderFormState {
  error?: string;
}

export async function createProviderAction(
  _prevState: ProviderFormState,
  formData: FormData
): Promise<ProviderFormState> {
  await requireSession();

  const name = String(formData.get("name") ?? "").trim();
  const type = String(formData.get("type") ?? "").trim();
  const apiKey = String(formData.get("apiKey") ?? "").trim();
  const isPaid = formData.get("isPaid") === "on";
  const priority = Number(formData.get("priority") ?? 100);
  const dailyLimitRaw = String(formData.get("dailyLimit") ?? "").trim();

  if (!name || !type) {
    return { error: "Nazwa i typ dostawcy są wymagane." };
  }

  try {
    createProvider({
      name,
      type,
      apiKey: apiKey || undefined,
      isPaid,
      allowPaid: false,
      priority: Number.isFinite(priority) ? priority : 100,
      dailyLimit: dailyLimitRaw ? Number(dailyLimitRaw) : null,
    });
    revalidatePath("/admin/agents");
    return {};
  } catch (err) {
    if (err instanceof Error && err.message.includes("UNIQUE")) {
      return { error: "Dostawca z tą nazwą już istnieje." };
    }
    throw err;
  }
}

export async function toggleProviderStatusAction(providerId: number, newStatus: "aktywny" | "wstrzymany") {
  await requireSession();
  setProviderStatus(providerId, newStatus);
  revalidatePath("/admin/agents");
}

/**
 * Jedyne miejsce, w którym administrator może wyraźnie zgodzić się na użycie
 * płatnego dostawcy (prompt.md: "Bezwzględna blokada płatności" /
 * "Automatyczne przełączanie dostawców"). Rejestr dostawców nigdy nie włącza
 * tej zgody samodzielnie.
 */
export async function setAllowPaidAction(providerId: number, allowPaid: boolean) {
  const session = await requireSession();
  db.update(providers).set({ allowPaid }).where(eq(providers.id, providerId)).run();
  logAdminAction(session.userId, "provider_paid_consent_changed", `providerId=${providerId} allowPaid=${allowPaid}`);
  revalidatePath("/admin/agents");
}
