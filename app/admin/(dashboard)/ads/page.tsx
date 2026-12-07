import { listAdvertisers, listCampaigns, listAllAdsWithStats } from "@/src/modules/ads/queries";
import { listMedia } from "@/src/modules/media/queries";
import { listCategories } from "@/src/modules/articles/queries";
import { getAdsenseConfig } from "@/src/modules/ads/adsense";
import { getSetting } from "@/src/modules/settings/queries";
import { AdvertiserSection } from "./AdvertiserSection";
import { CampaignSection } from "./CampaignSection";
import { AdSection } from "./AdSection";
import { AdsenseSection } from "./AdsenseSection";

export default async function AdsPage() {
  const advertisers = listAdvertisers();
  const campaigns = listCampaigns();
  const ads = listAllAdsWithStats();
  const mediaOptions = listMedia().slice(0, 50);
  const categories = listCategories();
  const adsense = getAdsenseConfig();
  const publisherId = getSetting("adsense_publisher_id") ?? "";

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-semibold text-neutral-900">System reklamowy</h1>

      <AdvertiserSection advertisers={advertisers} />

      <CampaignSection
        campaigns={campaigns.map((c) => ({
          id: c.id,
          name: c.name,
          advertiserName: c.advertiserName,
          startDate: c.startDate,
          endDate: c.endDate,
          isActive: c.isActive,
          impressionLimit: c.impressionLimit,
        }))}
        advertisers={advertisers}
        categories={categories}
      />

      <AdSection
        ads={ads}
        campaigns={campaigns.map((c) => ({ id: c.id, name: `${c.name} (${c.advertiserName})` }))}
        mediaOptions={mediaOptions.map((m) => ({ id: m.id, filename: m.filename }))}
      />

      <AdsenseSection enabled={adsense.enabled} publisherId={publisherId} />
    </div>
  );
}
