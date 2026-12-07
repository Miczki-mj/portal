import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import AdmZip from "adm-zip";

const TEST_DB_PATH = "./data/database/test-backup.sqlite";
const MEDIA_DIR = path.resolve(process.cwd(), "data", "media");
const BACKUPS_DIR = path.resolve(process.cwd(), "data", "backups");

describe("Backup i przywracanie (Etap X, integracyjny)", () => {
  const createdBackupFiles: string[] = [];

  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });

    fs.mkdirSync(MEDIA_DIR, { recursive: true });
    fs.writeFileSync(path.join(MEDIA_DIR, "backup-test-marker.txt"), "znacznik testowy");
  });

  afterAll(() => {
    for (const filename of createdBackupFiles) {
      const full = path.join(BACKUPS_DIR, filename);
      if (fs.existsSync(full)) fs.rmSync(full);
    }
    if (fs.existsSync(path.join(MEDIA_DIR, "backup-test-marker.txt"))) {
      fs.rmSync(path.join(MEDIA_DIR, "backup-test-marker.txt"));
    }

    const full = path.resolve(process.cwd(), TEST_DB_PATH);
    for (const suffix of ["", "-wal", "-shm"]) {
      try {
        if (fs.existsSync(full + suffix)) fs.rmSync(full + suffix);
      } catch {
        // restoreBackup() zamyka połączenie do bazy — na Windows uchwyt pliku
        // bywa zwalniany z niewielkim opóźnieniem; pominięcie nie wpływa na
        // wynik testów (katalog danych testowych i tak jest tymczasowy).
      }
    }
  });

  it("tworzy archiwum ZIP z bazą, mediami i manifestem", async () => {
    const { createBackup } = await import("@/src/modules/backups/backup");

    const info = createBackup();
    createdBackupFiles.push(info.filename);

    expect(info.manifest).not.toBeNull();
    expect(info.manifest?.items.map((i) => i.name)).toEqual(
      expect.arrayContaining(["database", "media"])
    );

    const zipPath = path.join(BACKUPS_DIR, info.filename);
    expect(fs.existsSync(zipPath)).toBe(true);

    const zip = new AdmZip(zipPath);
    const entries = zip.getEntries().map((e) => e.entryName);
    expect(entries.some((e) => e.startsWith("database/"))).toBe(true);
    expect(entries).toContain("media/backup-test-marker.txt");
    expect(entries).toContain("manifest.json");
  });

  it("listBackups zwraca utworzony backup z poprawnym manifestem", async () => {
    const { listBackups } = await import("@/src/modules/backups/backup");

    const list = listBackups();
    const found = list.find((b) => createdBackupFiles.includes(b.filename));
    expect(found).toBeDefined();
    expect(found?.manifest).not.toBeNull();
  });

  it("backupFilePath odrzuca próby path traversal", async () => {
    const { backupFilePath } = await import("@/src/modules/backups/backup");

    expect(() => backupFilePath("../../etc/passwd")).toThrow();
    expect(() => backupFilePath("plik.txt")).toThrow();
  });

  it("restoreBackup odtwarza media z archiwum i zapisuje backup bezpieczeństwa", async () => {
    const { createBackup, restoreBackup } = await import("@/src/modules/backups/backup");

    const snapshot = createBackup();
    createdBackupFiles.push(snapshot.filename);

    fs.rmSync(path.join(MEDIA_DIR, "backup-test-marker.txt"));
    expect(fs.existsSync(path.join(MEDIA_DIR, "backup-test-marker.txt"))).toBe(false);

    const { safetyBackup } = restoreBackup(snapshot.filename);
    createdBackupFiles.push(safetyBackup.filename);

    expect(fs.existsSync(path.join(MEDIA_DIR, "backup-test-marker.txt"))).toBe(true);
  });
});
