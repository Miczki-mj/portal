import { defineConfig } from "@playwright/test";
import { E2E_DB_PATH, E2E_SESSION_SECRET } from "./tests/e2e/constants";

const PORT = 3100;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  reporter: "line",
  use: {
    baseURL: BASE_URL,
    trace: "retain-on-failure",
  },
  webServer: {
    // Migracja i seed MUSZĄ zakończyć się przed startem `next dev` — stąd
    // sekwencyjne `&&` zamiast `globalSetup` (jego kolejność względem
    // uruchomienia webServera nie jest gwarantowana przez Playwright).
    command:
      "node -r tsconfig-paths/register ./node_modules/tsx/dist/cli.mjs tests/e2e/seed.ts && npm run dev -- -p " + PORT,
    url: BASE_URL,
    reuseExistingServer: false,
    timeout: 60_000,
    env: {
      DATABASE_PATH: E2E_DB_PATH,
      SESSION_SECRET: E2E_SESSION_SECRET,
    },
  },
});
