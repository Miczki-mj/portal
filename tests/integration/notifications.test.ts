import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-notifications.sqlite";
let closeDb: () => void;

describe("Powiadomienia w CMS (integracyjny)", () => {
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

  it("nowe powiadomienie jest nieprzeczytane i liczone w nagłówku", async () => {
    const { createNotification } = await import("@/src/modules/notifications/mutations");
    const { countUnreadNotifications, listNotifications } = await import("@/src/modules/notifications/queries");

    createNotification({ type: "nowy_artykul", title: "Tytuł", message: "Treść" });

    expect(countUnreadNotifications()).toBeGreaterThanOrEqual(1);
    expect(listNotifications()[0].isRead).toBe(false);
  });

  it("oznaczenie jako przeczytane zmniejsza licznik nieprzeczytanych", async () => {
    const { createNotification, markNotificationAsRead } = await import("@/src/modules/notifications/mutations");
    const { countUnreadNotifications } = await import("@/src/modules/notifications/queries");

    const before = countUnreadNotifications();
    const notification = createNotification({ type: "problem_zrodla", title: "Problem", message: "Opis" });
    expect(countUnreadNotifications()).toBe(before + 1);

    markNotificationAsRead(notification.id);
    expect(countUnreadNotifications()).toBe(before);
  });

  it("oznaczenie wszystkich jako przeczytane zeruje licznik", async () => {
    const { createNotification, markAllNotificationsAsRead } = await import("@/src/modules/notifications/mutations");
    const { countUnreadNotifications } = await import("@/src/modules/notifications/queries");

    createNotification({ type: "limit_wykorzystania", title: "Limit", message: "Opis" });
    createNotification({ type: "blad_agenta", title: "Błąd", message: "Opis" });
    expect(countUnreadNotifications()).toBeGreaterThan(0);

    markAllNotificationsAsRead();
    expect(countUnreadNotifications()).toBe(0);
  });
});
