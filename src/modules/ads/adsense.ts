import { getBooleanSetting, getSetting } from "@/src/modules/settings/queries";

/**
 * AdSense jest domyślnie wyłączony (prompt.md pkt 12 — "osobny, domyślnie
 * wyłączony moduł"). Włącza go wyłącznie ręczne ustawienie w CMS — ten
 * moduł nigdy nie włącza się sam i nigdy nie zgaduje publisher ID.
 */
export function getAdsenseConfig(): { enabled: boolean; publisherId: string | null } {
  const enabled = getBooleanSetting("adsense_enabled", false);
  const publisherId = getSetting("adsense_publisher_id");
  return { enabled: enabled && Boolean(publisherId), publisherId };
}
