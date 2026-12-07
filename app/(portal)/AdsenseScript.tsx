import Script from "next/script";
import { getAdsenseConfig } from "@/src/modules/ads/adsense";

/**
 * Domyślnie wyłączony (prompt.md pkt 12). Skrypt Google się nie wczytuje,
 * dopóki administrator nie włączy go ręcznie w CMS i nie poda publisher ID.
 */
export async function AdsenseScript() {
  const { enabled, publisherId } = getAdsenseConfig();
  if (!enabled || !publisherId) return null;

  return (
    <Script
      async
      src={`https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${publisherId}`}
      crossOrigin="anonymous"
      strategy="afterInteractive"
    />
  );
}
