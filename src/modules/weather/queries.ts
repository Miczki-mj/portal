import { desc } from "drizzle-orm";
import { db } from "@/src/database/client";
import { weatherSnapshots } from "@/src/database/schema";
import type { CurrentWeather, DailyForecastDay, WeatherWarning } from "./provider";

export interface LatestWeather {
  current: CurrentWeather;
  forecast: DailyForecastDay[];
  warnings: WeatherWarning[];
  fetchedAt: string;
  providerName: string;
}

/**
 * Zawsze zwraca najnowszy zapisany snapshot niezależnie od tego, kiedy
 * został pobrany — jeśli ostatni cykl workera się nie powiódł, portal
 * wciąż pokazuje "ostatnie poprawne dane" (prompt.md pkt 11), z czasem ich
 * aktualizacji widocznym dla czytelnika.
 */
export function getLatestWeather(): LatestWeather | null {
  const row = db.select().from(weatherSnapshots).orderBy(desc(weatherSnapshots.fetchedAt)).limit(1).get();
  if (!row) return null;

  return {
    current: JSON.parse(row.currentJson),
    forecast: JSON.parse(row.forecastJson),
    warnings: row.warningsJson ? JSON.parse(row.warningsJson) : [],
    fetchedAt: row.fetchedAt,
    providerName: row.providerName,
  };
}
