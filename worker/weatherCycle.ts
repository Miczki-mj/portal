import { fetchWeatherFromOpenMeteo } from "@/src/modules/weather/provider";
import { saveWeatherSnapshot } from "@/src/modules/weather/mutations";
import { createNotification } from "@/src/modules/notifications/mutations";

/**
 * Pobiera pogodę z Open-Meteo i zapisuje nowy snapshot. Przy błędzie nie
 * robi nic — poprzedni snapshot pozostaje w bazie i portal nadal pokazuje
 * "ostatnie poprawne dane" (prompt.md pkt 11), zamiast czyścić stan.
 */
export async function runWeatherCycle(): Promise<void> {
  try {
    const result = await fetchWeatherFromOpenMeteo();
    saveWeatherSnapshot("open-meteo", result);
    console.log("[pogoda] Zapisano nowy snapshot.");
  } catch (err) {
    console.error("[pogoda] Błąd pobierania — zachowano ostatnie poprawne dane.", err);
    createNotification({
      type: "problem_systemowy",
      title: "Błąd pobierania pogody",
      message: err instanceof Error ? err.message : "Nieznany błąd dostawcy pogody.",
      link: "/",
    });
  }
}
