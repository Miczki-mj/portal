import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-weather.sqlite";
let closeDb: () => void;

const safeFetchMock = vi.fn();
vi.mock("@/src/providers/http/safeFetch", () => ({
  safeFetch: (...args: unknown[]) => safeFetchMock(...args),
}));

const SAMPLE_RESPONSE = {
  current: { temperature_2m: 3.2, precipitation: 0, wind_speed_10m: 12.4, weather_code: 1, time: "2026-12-06T12:00" },
  daily: {
    time: ["2026-12-06", "2026-12-07"],
    temperature_2m_max: [4, 5],
    temperature_2m_min: [-1, 0],
    precipitation_sum: [0, 1.2],
    weather_code: [1, 61],
  },
};

describe("Pogoda (integracyjny)", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db, sqlite } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });
    closeDb = () => sqlite.close();
  });

  afterAll(() => {
    closeDb();
    const full = path.resolve(process.cwd(), TEST_DB_PATH);
    for (const suffix of ["", "-wal", "-shm"]) {
      if (fs.existsSync(full + suffix)) fs.rmSync(full + suffix);
    }
  });

  it("zapisuje snapshot z poprawnie sparsowanej odpowiedzi dostawcy", async () => {
    safeFetchMock.mockResolvedValueOnce({ status: 200, text: JSON.stringify(SAMPLE_RESPONSE), finalUrl: "" });

    const { fetchWeatherFromOpenMeteo } = await import("@/src/modules/weather/provider");
    const { saveWeatherSnapshot } = await import("@/src/modules/weather/mutations");
    const { getLatestWeather } = await import("@/src/modules/weather/queries");

    const result = await fetchWeatherFromOpenMeteo();
    saveWeatherSnapshot("open-meteo", result);

    const latest = getLatestWeather();
    expect(latest?.current.temperature).toBe(3.2);
    expect(latest?.forecast).toHaveLength(2);
    expect(latest?.providerName).toBe("open-meteo");
  });

  it("zachowuje ostatnie poprawne dane, gdy kolejne pobranie się nie powiedzie", async () => {
    safeFetchMock.mockRejectedValueOnce(new Error("Sieć nie odpowiada"));

    const { fetchWeatherFromOpenMeteo } = await import("@/src/modules/weather/provider");
    const { getLatestWeather } = await import("@/src/modules/weather/queries");

    const before = getLatestWeather();

    await expect(fetchWeatherFromOpenMeteo()).rejects.toThrow();

    const after = getLatestWeather();
    expect(after?.fetchedAt).toBe(before?.fetchedAt);
    expect(after?.current.temperature).toBe(before?.current.temperature);
  });
});
