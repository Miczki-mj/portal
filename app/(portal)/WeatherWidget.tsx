import { getLatestWeather } from "@/src/modules/weather/queries";

const WEATHER_CODE_LABELS: Record<number, string> = {
  0: "Bezchmurnie",
  1: "Głównie bezchmurnie",
  2: "Częściowo pochmurno",
  3: "Pochmurno",
  45: "Mgła",
  48: "Mgła z szadzią",
  51: "Lekka mżawka",
  53: "Mżawka",
  55: "Intensywna mżawka",
  61: "Słaby deszcz",
  63: "Deszcz",
  65: "Silny deszcz",
  71: "Słaby śnieg",
  73: "Śnieg",
  75: "Silny śnieg",
  80: "Przelotne opady",
  95: "Burza",
};

function weatherLabel(code: number): string {
  return WEATHER_CODE_LABELS[code] ?? "Warunki pogodowe";
}

export async function WeatherWidget() {
  const weather = getLatestWeather();
  if (!weather) return null;

  return (
    <div className="rounded border border-neutral-200 bg-neutral-50 p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-sm font-semibold text-neutral-700">Pogoda — Bielsko-Biała</h2>
        <span className="text-xs text-neutral-400">
          Aktualizacja: {new Date(weather.fetchedAt).toLocaleString("pl-PL")}
        </span>
      </div>

      <div className="mt-2 flex items-center gap-3">
        <p className="text-3xl font-bold text-neutral-900">{Math.round(weather.current.temperature)}°C</p>
        <div className="text-sm text-neutral-600">
          <p>{weatherLabel(weather.current.weatherCode)}</p>
          <p>Wiatr: {Math.round(weather.current.windSpeed)} km/h</p>
          {weather.current.precipitation > 0 ? <p>Opady: {weather.current.precipitation} mm</p> : null}
        </div>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-xs">
        {weather.forecast.map((day) => (
          <div key={day.date} className="rounded bg-white px-1 py-2">
            <p className="text-neutral-500">
              {new Date(day.date).toLocaleDateString("pl-PL", { weekday: "short" })}
            </p>
            <p className="font-medium text-neutral-900">{Math.round(day.temperatureMax)}°</p>
            <p className="text-neutral-400">{Math.round(day.temperatureMin)}°</p>
          </div>
        ))}
      </div>

      {weather.warnings.length > 0 ? (
        <ul className="mt-3 space-y-1 text-xs text-amber-700">
          {weather.warnings.map((w, i) => (
            <li key={i}>⚠ {w.event}: {w.description}</li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
