import { safeFetch } from "@/src/providers/http/safeFetch";

// Bielsko-Biała
const LATITUDE = 49.8224;
const LONGITUDE = 19.0444;

export interface CurrentWeather {
  temperature: number;
  windSpeed: number;
  precipitation: number;
  weatherCode: number;
  time: string;
}

export interface DailyForecastDay {
  date: string;
  temperatureMax: number;
  temperatureMin: number;
  precipitationSum: number;
  weatherCode: number;
}

export interface WeatherWarning {
  event: string;
  description: string;
  start: string;
  end: string;
}

export interface WeatherResult {
  current: CurrentWeather;
  forecast: DailyForecastDay[];
  warnings: WeatherWarning[];
}

/**
 * Open-Meteo — darmowe API bez klucza (prompt.md: "Dane mają pochodzić z
 * dostępnych bezpłatnych API"). Zwraca aktualne warunki, prognozę na 7 dni
 * i ostrzeżenia, gdy dostawca je udostępnia dla danej lokalizacji.
 */
export async function fetchWeatherFromOpenMeteo(): Promise<WeatherResult> {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${LATITUDE}&longitude=${LONGITUDE}` +
    `&current=temperature_2m,precipitation,wind_speed_10m,weather_code` +
    `&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code` +
    `&timezone=Europe%2FWarsaw&forecast_days=7`;

  const response = await safeFetch(url);
  if (response.status !== 200) {
    throw new Error(`Open-Meteo zwróciło status ${response.status}`);
  }

  const data = JSON.parse(response.text);

  const current: CurrentWeather = {
    temperature: data.current.temperature_2m,
    windSpeed: data.current.wind_speed_10m,
    precipitation: data.current.precipitation,
    weatherCode: data.current.weather_code,
    time: data.current.time,
  };

  const forecast: DailyForecastDay[] = data.daily.time.map((date: string, i: number) => ({
    date,
    temperatureMax: data.daily.temperature_2m_max[i],
    temperatureMin: data.daily.temperature_2m_min[i],
    precipitationSum: data.daily.precipitation_sum[i],
    weatherCode: data.daily.weather_code[i],
  }));

  // Open-Meteo (darmowy tier) nie udostępnia ostrzeżeń pogodowych dla Polski —
  // pole zostaje puste; struktura jest przygotowana na dostawcę, który je udostępni.
  const warnings: WeatherWarning[] = [];

  return { current, forecast, warnings };
}
