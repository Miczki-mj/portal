import { listSources } from "@/src/modules/sources/queries";
import { fetchAndStoreSource } from "@/src/modules/sources/runFetchCycle";
import { fetchRssSource } from "@/src/modules/sources/fetchers/rss";
import { fetchPageSource } from "@/src/modules/sources/fetchers/page";
import type { FetchedItem } from "@/src/modules/sources/fetchers/types";

const DELAY_BETWEEN_SOURCES_MS = 2000;

function pickFetcher(type: string): (url: string) => Promise<FetchedItem[]> {
  return type === "rss" ? fetchRssSource : fetchPageSource;
}

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runMonitoringCycle(): Promise<void> {
  const activeSources = listSources().filter((s) => s.status === "aktywne");

  console.log(`[monitoring] Start cyklu — ${activeSources.length} aktywnych źródeł.`);

  for (const source of activeSources) {
    const fetchFn = pickFetcher(source.type);
    const summary = await fetchAndStoreSource(source, fetchFn);

    if (summary.status === "blad") {
      console.error(`[monitoring] BŁĄD: ${source.name} (${source.url}) — ${summary.errorMessage}`);
    } else {
      console.log(
        `[monitoring] ${source.name}: status=${summary.status}, znaleziono=${summary.itemsFound}, nowe=${summary.newItems}`
      );
    }

    await delay(DELAY_BETWEEN_SOURCES_MS);
  }

  console.log("[monitoring] Cykl zakończony.");
}
