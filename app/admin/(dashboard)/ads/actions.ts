"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/security/session";
import { logAdminAction } from "@/src/security/auditLog";
import {
  createAdvertiser,
  deleteAdvertiser,
  createCampaign,
  setCampaignActive,
  deleteCampaign,
  createAd,
  setAdActive,
  deleteAd,
} from "@/src/modules/ads/mutations";
import { setSetting } from "@/src/modules/settings/mutations";
import { AD_PLACEMENTS } from "@/src/database/schema";

export interface AdsFormState {
  error?: string;
}

export async function createAdvertiserAction(_prevState: AdsFormState, formData: FormData): Promise<AdsFormState> {
  await requireSession();
  const name = String(formData.get("name") ?? "").trim();
  if (!name) return { error: "Nazwa reklamodawcy jest wymagana." };

  createAdvertiser({
    name,
    contactEmail: String(formData.get("contactEmail") ?? "").trim() || null,
    contactPhone: String(formData.get("contactPhone") ?? "").trim() || null,
    notes: String(formData.get("notes") ?? "").trim() || null,
  });
  revalidatePath("/admin/ads");
  return {};
}

export async function deleteAdvertiserAction(id: number) {
  await requireSession();
  deleteAdvertiser(id);
  revalidatePath("/admin/ads");
}

export async function createCampaignAction(_prevState: AdsFormState, formData: FormData): Promise<AdsFormState> {
  await requireSession();

  const advertiserId = Number(formData.get("advertiserId"));
  const name = String(formData.get("name") ?? "").trim();
  const startDate = String(formData.get("startDate") ?? "");
  const endDate = String(formData.get("endDate") ?? "");
  const impressionLimitRaw = String(formData.get("impressionLimit") ?? "").trim();
  const categoryIdRaw = String(formData.get("categoryId") ?? "").trim();

  if (!advertiserId || !name || !startDate || !endDate) {
    return { error: "Reklamodawca, nazwa i terminy emisji są wymagane." };
  }
  if (endDate < startDate) {
    return { error: "Data zakończenia nie może być wcześniejsza niż data startu." };
  }

  createCampaign({
    advertiserId,
    name,
    startDate,
    endDate,
    impressionLimit: impressionLimitRaw ? Number(impressionLimitRaw) : null,
    categoryId: categoryIdRaw ? Number(categoryIdRaw) : null,
  });
  revalidatePath("/admin/ads");
  return {};
}

export async function toggleCampaignActiveAction(id: number, isActive: boolean) {
  await requireSession();
  setCampaignActive(id, isActive);
  revalidatePath("/admin/ads");
}

export async function deleteCampaignAction(id: number) {
  await requireSession();
  deleteCampaign(id);
  revalidatePath("/admin/ads");
}

export async function createAdAction(_prevState: AdsFormState, formData: FormData): Promise<AdsFormState> {
  await requireSession();

  const campaignId = Number(formData.get("campaignId"));
  const placement = String(formData.get("placement") ?? "");
  const targetUrl = String(formData.get("targetUrl") ?? "").trim();
  const altText = String(formData.get("altText") ?? "").trim();
  const mediaIdRaw = String(formData.get("mediaId") ?? "").trim();

  if (!campaignId || !(AD_PLACEMENTS as readonly string[]).includes(placement) || !targetUrl || !altText) {
    return { error: "Kampania, miejsce, link docelowy i opis alternatywny są wymagane." };
  }
  if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
    return { error: "Link docelowy musi zaczynać się od http:// lub https://" };
  }

  createAd({
    campaignId,
    placement: placement as (typeof AD_PLACEMENTS)[number],
    targetUrl,
    altText,
    mediaId: mediaIdRaw ? Number(mediaIdRaw) : null,
  });
  revalidatePath("/admin/ads");
  return {};
}

export async function toggleAdActiveAction(id: number, isActive: boolean) {
  await requireSession();
  setAdActive(id, isActive);
  revalidatePath("/admin/ads");
}

export async function deleteAdAction(id: number) {
  await requireSession();
  deleteAd(id);
  revalidatePath("/admin/ads");
}

export async function setAdsenseSettingsAction(_prevState: AdsFormState, formData: FormData): Promise<AdsFormState> {
  const session = await requireSession();

  const enabled = formData.get("enabled") === "on";
  const publisherId = String(formData.get("publisherId") ?? "").trim();

  if (enabled && !publisherId) {
    return { error: "Aby włączyć AdSense, podaj identyfikator wydawcy." };
  }

  setSetting("adsense_enabled", enabled ? "true" : "false");
  setSetting("adsense_publisher_id", publisherId);
  logAdminAction(session.userId, "adsense_settings_changed", `enabled=${enabled}`);
  revalidatePath("/admin/ads");
  revalidatePath("/");
  return {};
}
