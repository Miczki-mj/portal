import { and, count, desc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/src/database/client";
import { advertisers, campaigns, ads, adImpressions, adClicks, media } from "@/src/database/schema";

export function listAdvertisers() {
  return db.select().from(advertisers).orderBy(advertisers.name).all();
}

export function getAdvertiserById(id: number) {
  return db.select().from(advertisers).where(eq(advertisers.id, id)).get();
}

export function listCampaigns() {
  return db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      advertiserId: campaigns.advertiserId,
      advertiserName: advertisers.name,
      startDate: campaigns.startDate,
      endDate: campaigns.endDate,
      isActive: campaigns.isActive,
      impressionLimit: campaigns.impressionLimit,
      categoryId: campaigns.categoryId,
    })
    .from(campaigns)
    .innerJoin(advertisers, eq(campaigns.advertiserId, advertisers.id))
    .orderBy(desc(campaigns.startDate))
    .all();
}

export function getCampaignById(id: number) {
  return db.select().from(campaigns).where(eq(campaigns.id, id)).get();
}

export function listAdsForCampaign(campaignId: number) {
  return db.select().from(ads).where(eq(ads.campaignId, campaignId)).all();
}

export function listAllAdsWithStats() {
  const rows = db
    .select({
      id: ads.id,
      placement: ads.placement,
      targetUrl: ads.targetUrl,
      altText: ads.altText,
      isActive: ads.isActive,
      campaignName: campaigns.name,
      advertiserName: advertisers.name,
      campaignId: campaigns.id,
    })
    .from(ads)
    .innerJoin(campaigns, eq(ads.campaignId, campaigns.id))
    .innerJoin(advertisers, eq(campaigns.advertiserId, advertisers.id))
    .all();

  return rows.map((row) => {
    const impressions = db.select({ c: count() }).from(adImpressions).where(eq(adImpressions.adId, row.id)).get();
    const clicks = db.select({ c: count() }).from(adClicks).where(eq(adClicks.adId, row.id)).get();
    const impressionCount = impressions?.c ?? 0;
    const clickCount = clicks?.c ?? 0;

    return {
      ...row,
      impressionCount,
      clickCount,
      ctr: impressionCount > 0 ? clickCount / impressionCount : 0,
    };
  });
}

export function getAdImageUrl(mediaId: number | null): string | null {
  if (!mediaId) return null;
  const row = db.select({ webpPaths: media.webpPaths }).from(media).where(eq(media.id, mediaId)).get();
  if (!row) return null;
  const parsed = JSON.parse(row.webpPaths) as { medium: string };
  return `/api/media/${parsed.medium}`;
}

/**
 * Kandydaci na dane miejsce: aktywna kampania (i reklama), w oknie dat,
 * dopasowana do kategorii gdy kampania ją ustawia (bez profilowania
 * czytelnika — dopasowanie do treści, nie do osoby).
 */
export function listEligibleAdsForPlacement(
  placement: (typeof ads.$inferSelect)["placement"],
  categoryId: number | null
) {
  const now = new Date().toISOString().slice(0, 10);

  const rows = db
    .select({
      id: ads.id,
      targetUrl: ads.targetUrl,
      altText: ads.altText,
      mediaId: ads.mediaId,
      campaignId: campaigns.id,
      impressionLimit: campaigns.impressionLimit,
      campaignCategoryId: campaigns.categoryId,
    })
    .from(ads)
    .innerJoin(campaigns, eq(ads.campaignId, campaigns.id))
    .where(
      and(
        eq(ads.placement, placement),
        eq(ads.isActive, true),
        eq(campaigns.isActive, true),
        lte(campaigns.startDate, now),
        gte(campaigns.endDate, now)
      )
    )
    .all();

  return rows.filter((row) => {
    if (row.campaignCategoryId && categoryId && row.campaignCategoryId !== categoryId) return false;
    if (row.impressionLimit) {
      const used = db.select({ c: count() }).from(adImpressions).where(eq(adImpressions.adId, row.id)).get();
      if ((used?.c ?? 0) >= row.impressionLimit) return false;
    }
    return true;
  });
}
