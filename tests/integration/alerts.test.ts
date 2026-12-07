import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-alerts.sqlite";
let closeDb: () => void;

describe("System kryzysowy / alerty (integracyjny)", () => {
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

  it("nowy alert jest aktywny i widoczny na pasku ostrzegawczym", async () => {
    const { createAlert } = await import("@/src/modules/alerts/mutations");
    const { listActiveAlerts } = await import("@/src/modules/alerts/queries");

    const alert = createAlert({
      title: "Zanieczyszczenie powietrza",
      content: "Przekroczone normy pyłu PM10.",
      level: "ostrzezenie",
      source: "Wojewódzki Inspektorat Ochrony Środowiska",
      expiresAt: "2027-01-01T00:00:00.000Z",
    });

    expect(listActiveAlerts().some((a) => a.id === alert.id)).toBe(true);
  });

  it("odwołanie alertu usuwa go z listy aktywnych, ale pozostaje w historii", async () => {
    const { createAlert, revokeAlert } = await import("@/src/modules/alerts/mutations");
    const { listActiveAlerts, listAlertHistory } = await import("@/src/modules/alerts/queries");

    const alert = createAlert({
      title: "Alert do odwołania",
      content: "Treść.",
      level: "informacja",
      source: "Administrator",
      expiresAt: "2027-01-01T00:00:00.000Z",
    });
    revokeAlert(alert.id);

    expect(listActiveAlerts().some((a) => a.id === alert.id)).toBe(false);
    expect(listAlertHistory().some((a) => a.id === alert.id)).toBe(true);
  });

  it("automatyczne wygaszanie oznacza przeterminowane alerty jako wygasły", async () => {
    const { createAlert, expireOutdatedAlerts } = await import("@/src/modules/alerts/mutations");
    const { listActiveAlerts, getAlertById } = await import("@/src/modules/alerts/queries");

    const outdated = createAlert({
      title: "Alert przeterminowany",
      content: "Treść.",
      level: "alarm",
      source: "Administrator",
      expiresAt: "2020-01-01T00:00:00.000Z",
    });

    const expiredCount = expireOutdatedAlerts();
    expect(expiredCount).toBeGreaterThanOrEqual(1);

    expect(getAlertById(outdated.id)?.status).toBe("wygasly");
    expect(listActiveAlerts().some((a) => a.id === outdated.id)).toBe(false);
  });
});
