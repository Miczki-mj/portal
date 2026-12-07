import { selectAdForPlacement } from "@/src/modules/ads/selection";
import type { AD_PLACEMENTS } from "@/src/database/schema";

/**
 * Jedno miejsce reklamowe. Nic nie renderuje, gdy brak uprawnionej reklamy
 * (żadnego fikcyjnego placeholdera) — zgodnie z "Włączanie i wyłączanie
 * reklam" z prompt.md, nieaktywne/wygasłe kampanie po prostu nie zajmują
 * miejsca na stronie.
 */
export async function AdSlot({
  placement,
  categoryId,
}: {
  placement: (typeof AD_PLACEMENTS)[number];
  categoryId?: number | null;
}) {
  const ad = selectAdForPlacement(placement, categoryId ?? null);
  if (!ad) return null;

  return (
    <a
      href={`/api/ads/click/${ad.id}`}
      target="_blank"
      rel="noopener noreferrer sponsored"
      className="block overflow-hidden rounded border border-neutral-200"
    >
      {ad.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={ad.imageUrl} alt={ad.altText} className="w-full object-cover" />
      ) : (
        <div className="p-3 text-center text-sm text-neutral-600">{ad.altText}</div>
      )}
      <p className="bg-neutral-50 px-2 py-0.5 text-center text-[10px] uppercase text-neutral-400">Reklama</p>
    </a>
  );
}
