import { getBooleanSetting, getSetting } from "@/src/modules/settings/queries";
import { setSetting } from "@/src/modules/settings/mutations";
import { storeProviderKey, decryptProviderKey, deleteProviderKey } from "@/src/security/apiKeys";

const ENABLED_KEY = "facebook_enabled";
const PAGE_ID_KEY = "facebook_page_id";
const TOKEN_REF_KEY = "facebook_access_token_ref";
const AUTO_CATEGORIES_KEY = "facebook_auto_publish_category_ids";

export interface FacebookSettings {
  enabled: boolean;
  pageId: string | null;
  hasAccessToken: boolean;
  autoPublishCategoryIds: number[];
}

/** Moduł Meta jest domyślnie wyłączony (prompt.md pkt 13) — tylko administrator może go włączyć. */
export function getFacebookSettings(): FacebookSettings {
  const autoRaw = getSetting(AUTO_CATEGORIES_KEY);
  return {
    enabled: getBooleanSetting(ENABLED_KEY, false),
    pageId: getSetting(PAGE_ID_KEY),
    hasAccessToken: Boolean(getSetting(TOKEN_REF_KEY)),
    autoPublishCategoryIds: autoRaw ? (JSON.parse(autoRaw) as number[]) : [],
  };
}

export function getFacebookAccessToken(): string | null {
  const ref = getSetting(TOKEN_REF_KEY);
  if (!ref) return null;
  return decryptProviderKey(ref);
}

export function setFacebookEnabled(enabled: boolean) {
  setSetting(ENABLED_KEY, enabled ? "true" : "false");
}

export function setFacebookPageId(pageId: string) {
  setSetting(PAGE_ID_KEY, pageId);
}

export function setFacebookAccessToken(token: string) {
  const previousRef = getSetting(TOKEN_REF_KEY);
  if (previousRef) deleteProviderKey(previousRef);

  const ref = storeProviderKey(token);
  setSetting(TOKEN_REF_KEY, ref);
}

export function setFacebookAutoPublishCategories(categoryIds: number[]) {
  setSetting(AUTO_CATEGORIES_KEY, JSON.stringify(categoryIds));
}
