import { db } from "@/src/database/client";
import { weatherSnapshots } from "@/src/database/schema";
import type { WeatherResult } from "./provider";

export function saveWeatherSnapshot(providerName: string, result: WeatherResult) {
  return db
    .insert(weatherSnapshots)
    .values({
      providerName,
      currentJson: JSON.stringify(result.current),
      forecastJson: JSON.stringify(result.forecast),
      warningsJson: JSON.stringify(result.warnings),
    })
    .returning()
    .get();
}
