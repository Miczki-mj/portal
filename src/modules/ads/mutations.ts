import { eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { advertisers, campaigns, ads, adImpressions, adClicks } from "@/src/database/schema";

export interface AdvertiserInput {
  name: string;
  contactEmail?: string | null;
  contactPhone?: string | null;
  notes?: string | null;
}

export function createAdvertiser(input: AdvertiserInput) {
  return db.insert(advertisers).values(input).returning().get();
}

export function deleteAdvertiser(id: number) {
  db.delete(advertisers).where(eq(advertisers.id, id)).run();
}

export interface CampaignInput {
  advertiserId: number;
  name: string;
  startDate: string;
  endDate: string;
  impressionLimit?: number | null;
  categoryId?: number | null;
}

export function createCampaign(input: CampaignInput) {
  return db
    .insert(campaigns)
    .values({
      advertiserId: input.advertiserId,
      name: input.name,
      startDate: input.startDate,
      endDate: input.endDate,
      impressionLimit: input.impressionLimit ?? null,
      categoryId: input.categoryId ?? null,
      isActive: true,
    })
    .returning()
    .get();
}

export function setCampaignActive(id: number, isActive: boolean) {
  db.update(campaigns).set({ isActive }).where(eq(campaigns.id, id)).run();
}

export function deleteCampaign(id: number) {
  db.delete(campaigns).where(eq(campaigns.id, id)).run();
}

export interface AdInput {
  campaignId: number;
  placement: (typeof ads.$inferSelect)["placement"];
  mediaId?: number | null;
  targetUrl: string;
  altText: string;
}

export function createAd(input: AdInput) {
  return db
    .insert(ads)
    .values({
      campaignId: input.campaignId,
      placement: input.placement,
      mediaId: input.mediaId ?? null,
      targetUrl: input.targetUrl,
      altText: input.altText,
      isActive: true,
    })
    .returning()
    .get();
}

export function setAdActive(id: number, isActive: boolean) {
  db.update(ads).set({ isActive }).where(eq(ads.id, id)).run();
}

export function deleteAd(id: number) {
  db.delete(ads).where(eq(ads.id, id)).run();
}

export function recordAdImpression(adId: number) {
  db.insert(adImpressions).values({ adId }).run();
}

export function recordAdClick(adId: number) {
  db.insert(adClicks).values({ adId }).run();
}
