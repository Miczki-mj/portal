import { listEligibleAdsForPlacement, getAdImageUrl } from "./queries";
import { recordAdImpression } from "./mutations";
import type { AD_PLACEMENTS } from "@/src/database/schema";

export interface SelectedAd {
  id: number;
  targetUrl: string;
  altText: string;
  imageUrl: string | null;
}

/**
 * Wybiera reklamę dla danego miejsca i opcjonalnej kategorii artykułu,
 * preferując kampanie dopasowane do tej kategorii, i zapisuje wyświetlenie.
 * Zwraca `null`, gdy nie ma żadnej uprawnionej reklamy — strona wtedy po
 * prostu nie renderuje slotu (nigdy fikcyjnego/ukrytego placeholdera).
 */
export function selectAdForPlacement(
  placement: (typeof AD_PLACEMENTS)[number],
  categoryId: number | null
): SelectedAd | null {
  const eligible = listEligibleAdsForPlacement(placement, categoryId);
  if (eligible.length === 0) return null;

  const matchingCategory = eligible.filter((ad) => ad.campaignCategoryId === categoryId && categoryId !== null);
  const pool = matchingCategory.length > 0 ? matchingCategory : eligible;
  const chosen = pool[Math.floor(Math.random() * pool.length)];

  recordAdImpression(chosen.id);

  return {
    id: chosen.id,
    targetUrl: chosen.targetUrl,
    altText: chosen.altText,
    imageUrl: getAdImageUrl(chosen.mediaId),
  };
}
