import { NextRequest, NextResponse } from "next/server";
import { db } from "@/src/database/client";
import { ads } from "@/src/database/schema";
import { eq } from "drizzle-orm";
import { recordAdClick } from "@/src/modules/ads/mutations";

/**
 * Jedyna droga kliknięcia reklamy — zapisuje klik (tylko `adId` + czas,
 * zero danych osobowych) i przekierowuje na cel. Nigdy nie loguje IP,
 * identyfikatora czytelnika ani treści zapytania.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ adId: string }> }) {
  const { adId } = await params;
  const ad = db.select().from(ads).where(eq(ads.id, Number(adId))).get();

  if (!ad) {
    return NextResponse.json({ error: "Nie znaleziono reklamy." }, { status: 404 });
  }

  recordAdClick(ad.id);
  return NextResponse.redirect(ad.targetUrl);
}
