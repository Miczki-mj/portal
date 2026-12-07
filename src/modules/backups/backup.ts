import fs from "node:fs";
import path from "node:path";
import AdmZip from "adm-zip";
import { env } from "@/src/config/env";
import { sqlite } from "@/src/database/client";

const BACKUPS_DIR = path.resolve(process.cwd(), "data", "backups");
const MEDIA_DIR = path.resolve(process.cwd(), "data", "media");
const DB_PATH = path.resolve(process.cwd(), /* turbopackIgnore: true */ env.DATABASE_PATH);
const ENV_EXAMPLE_PATH = path.resolve(process.cwd(), ".env.example");
const PACKAGE_JSON_PATH = path.resolve(process.cwd(), "package.json");

export interface BackupManifest {
  createdAt: string;
  appVersion: string;
  items: Array<{ name: string; sizeBytes: number }>;
}

export interface BackupInfo {
  filename: string;
  sizeBytes: number;
  createdAt: string;
  manifest: BackupManifest | null;
}

function appVersion(): string {
  const pkg = JSON.parse(fs.readFileSync(PACKAGE_JSON_PATH, "utf-8"));
  return pkg.version ?? "0.0.0";
}

function dirSizeAndCount(dir: string): { sizeBytes: number; fileCount: number } {
  if (!fs.existsSync(dir)) return { sizeBytes: 0, fileCount: 0 };
  let sizeBytes = 0;
  let fileCount = 0;
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, {
      withFileTypes: true,
      recursive: true,
    } as unknown as fs.ObjectEncodingOptions) as unknown as fs.Dirent[];
  } catch {
    return { sizeBytes, fileCount };
  }
  for (const entry of entries) {
    const e = entry as unknown as fs.Dirent & { parentPath?: string; path?: string };
    if (e.isFile()) {
      const base = e.parentPath ?? e.path ?? dir;
      try {
        sizeBytes += fs.statSync(path.join(base, e.name)).size;
        fileCount += 1;
      } catch {
        // Plik mógł zostać usunięty w trakcie skanowania (np. równoległe testy) — pomijamy.
      }
    }
  }
  return { sizeBytes, fileCount };
}

/**
 * Pakuje bazę SQLite, katalog mediów, `.env.example` (nigdy `.env.local`)
 * i wersję aplikacji do jednego archiwum ZIP. Backup zawsze wyłącznie na
 * żądanie (prompt.md: "Backup ręczny na żądanie") — bez automatycznego
 * harmonogramu w workerze.
 */
export function createBackup(): BackupInfo {
  fs.mkdirSync(BACKUPS_DIR, { recursive: true });

  // Checkpoint WAL, żeby archiwum zawierało kompletny, spójny stan bazy.
  sqlite.pragma("wal_checkpoint(TRUNCATE)");

  const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
  const filename = `backup-${timestamp}.zip`;
  const zipPath = path.join(BACKUPS_DIR, filename);

  const zip = new AdmZip();
  const items: BackupManifest["items"] = [];

  if (fs.existsSync(DB_PATH)) {
    zip.addLocalFile(DB_PATH, "database", path.basename(DB_PATH));
    items.push({ name: "database", sizeBytes: fs.statSync(DB_PATH).size });
  }

  const mediaStats = dirSizeAndCount(MEDIA_DIR);
  if (fs.existsSync(MEDIA_DIR)) {
    zip.addLocalFolder(MEDIA_DIR, "media");
  }
  items.push({ name: "media", sizeBytes: mediaStats.sizeBytes });

  if (fs.existsSync(ENV_EXAMPLE_PATH)) {
    zip.addLocalFile(ENV_EXAMPLE_PATH, "", ".env.example");
    items.push({ name: ".env.example", sizeBytes: fs.statSync(ENV_EXAMPLE_PATH).size });
  }

  const manifest: BackupManifest = {
    createdAt: new Date().toISOString(),
    appVersion: appVersion(),
    items,
  };
  zip.addFile("manifest.json", Buffer.from(JSON.stringify(manifest, null, 2), "utf-8"));

  zip.writeZip(zipPath);

  return {
    filename,
    sizeBytes: fs.statSync(zipPath).size,
    createdAt: manifest.createdAt,
    manifest,
  };
}

export function listBackups(): BackupInfo[] {
  if (!fs.existsSync(BACKUPS_DIR)) return [];
  return fs
    .readdirSync(BACKUPS_DIR)
    .filter((f) => f.endsWith(".zip"))
    .map((filename) => {
      const fullPath = path.join(BACKUPS_DIR, filename);
      const stat = fs.statSync(fullPath);
      let manifest: BackupManifest | null = null;
      try {
        const zip = new AdmZip(fullPath);
        const entry = zip.getEntry("manifest.json");
        if (entry) manifest = JSON.parse(entry.getData().toString("utf-8"));
      } catch {
        manifest = null;
      }
      return {
        filename,
        sizeBytes: stat.size,
        createdAt: manifest?.createdAt ?? stat.mtime.toISOString(),
        manifest,
      };
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function backupFilePath(filename: string): string {
  const safeName = path.basename(filename);
  if (safeName !== filename || !filename.endsWith(".zip")) {
    throw new Error("Nieprawidłowa nazwa pliku backupu.");
  }
  return path.join(BACKUPS_DIR, safeName);
}

export class BackupNotFoundError extends Error {
  constructor() {
    super("Backup nie został znaleziony.");
    this.name = "BackupNotFoundError";
  }
}

/**
 * Przywraca bazę i media z archiwum. Zawsze najpierw wykonuje backup
 * bieżącego stanu (prompt.md: ochrona przed utratą danych przy przywracaniu).
 */
export function restoreBackup(filename: string): { safetyBackup: BackupInfo } {
  const zipPath = backupFilePath(filename);
  if (!fs.existsSync(zipPath)) {
    throw new BackupNotFoundError();
  }

  const safetyBackup = createBackup();

  sqlite.pragma("wal_checkpoint(TRUNCATE)");
  sqlite.close();

  try {
    const zip = new AdmZip(zipPath);
    const dbEntry = zip.getEntries().find((e) => e.entryName.startsWith("database/"));
    if (dbEntry) {
      fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
      fs.writeFileSync(DB_PATH, dbEntry.getData());
      for (const suffix of ["-wal", "-shm"]) {
        const sidecar = `${DB_PATH}${suffix}`;
        if (fs.existsSync(sidecar)) fs.rmSync(sidecar);
      }
    }

    if (fs.existsSync(MEDIA_DIR)) {
      fs.rmSync(MEDIA_DIR, { recursive: true, force: true });
    }
    fs.mkdirSync(MEDIA_DIR, { recursive: true });
    for (const entry of zip.getEntries()) {
      if (entry.entryName.startsWith("media/") && !entry.isDirectory) {
        const relPath = entry.entryName.slice("media/".length);
        const destPath = path.join(MEDIA_DIR, relPath);
        fs.mkdirSync(path.dirname(destPath), { recursive: true });
        fs.writeFileSync(destPath, entry.getData());
      }
    }
  } finally {
    // Baza zostanie ponownie otwarta przy następnym imporcie `db` (restart
    // procesu Next.js/workera jest wymagany po przywróceniu — patrz CMS).
  }

  return { safetyBackup };
}

export { BACKUPS_DIR };
