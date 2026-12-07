"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/security/session";
import { logAdminAction } from "@/src/security/auditLog";
import { sourceInputSchema } from "@/src/shared/validation/source";
import {
  createSource,
  deleteSource,
  setSourceStatus,
  setSourceAutoApproveEvents,
  setSourceIsCrisisSource,
} from "@/src/modules/sources/mutations";
import { fetchAndStoreSource } from "@/src/modules/sources/runFetchCycle";
import { fetchRssSource } from "@/src/modules/sources/fetchers/rss";
import { fetchPageSource } from "@/src/modules/sources/fetchers/page";
import { getSourceById } from "@/src/modules/sources/queries";

export interface SourceFormState {
  error?: string;
}

export async function createSourceAction(
  _prevState: SourceFormState,
  formData: FormData
): Promise<SourceFormState> {
  await requireSession();

  const parsed = sourceInputSchema.safeParse({
    name: formData.get("name"),
    url: formData.get("url"),
    type: formData.get("type"),
    description: formData.get("description") ?? "",
    status: "aktywne",
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Nieprawidłowe dane formularza." };
  }

  try {
    createSource(parsed.data);
    revalidatePath("/admin/sources");
    return {};
  } catch (err) {
    if (err instanceof Error && err.message.includes("UNIQUE")) {
      return { error: "Źródło z tym adresem URL już istnieje." };
    }
    throw err;
  }
}

export async function toggleSourceStatusAction(sourceId: number, newStatus: "aktywne" | "wstrzymane") {
  const session = await requireSession();
  setSourceStatus(sourceId, newStatus);
  logAdminAction(session.userId, "source_status_changed", `sourceId=${sourceId} status=${newStatus}`);
  revalidatePath("/admin/sources");
}

export async function removeSourceAction(sourceId: number) {
  await requireSession();
  deleteSource(sourceId);
  revalidatePath("/admin/sources");
}

export async function toggleAutoApproveEventsAction(sourceId: number, value: boolean) {
  await requireSession();
  setSourceAutoApproveEvents(sourceId, value);
  revalidatePath("/admin/sources");
}

export async function toggleCrisisSourceAction(sourceId: number, value: boolean) {
  await requireSession();
  setSourceIsCrisisSource(sourceId, value);
  revalidatePath("/admin/sources");
}

export async function fetchNowAction(sourceId: number) {
  await requireSession();
  const source = getSourceById(sourceId);
  if (!source) return;

  const fetchFn = source.type === "rss" ? fetchRssSource : fetchPageSource;
  await fetchAndStoreSource(source, fetchFn);
  revalidatePath("/admin/sources");
}
