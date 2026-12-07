"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/security/session";
import { logAdminAction } from "@/src/security/auditLog";
import {
  setFacebookEnabled,
  setFacebookPageId,
  setFacebookAccessToken,
  setFacebookAutoPublishCategories,
} from "@/src/modules/facebook/settings";
import { markFacebookPostPublishedManually } from "@/src/modules/facebook/mutations";

export interface FacebookSettingsFormState {
  error?: string;
}

export async function saveFacebookSettingsAction(
  _prevState: FacebookSettingsFormState,
  formData: FormData
): Promise<FacebookSettingsFormState> {
  const session = await requireSession();

  const enabled = formData.get("enabled") === "on";
  const pageId = String(formData.get("pageId") ?? "").trim();
  const accessToken = String(formData.get("accessToken") ?? "").trim();
  const categoryIds = formData.getAll("categoryIds").map((v) => Number(v));

  if (enabled && !pageId) {
    return { error: "Aby włączyć moduł, podaj identyfikator strony (Page ID)." };
  }

  setFacebookEnabled(enabled);
  setFacebookPageId(pageId);
  if (accessToken) setFacebookAccessToken(accessToken);
  setFacebookAutoPublishCategories(categoryIds);
  logAdminAction(session.userId, "facebook_settings_changed", `enabled=${enabled}`);

  revalidatePath("/admin/facebook");
  return {};
}

export async function markFacebookPostPublishedManuallyAction(id: number) {
  await requireSession();
  markFacebookPostPublishedManually(id);
  revalidatePath("/admin/facebook");
}
