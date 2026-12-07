import fs from "node:fs";
import path from "node:path";
import { sql, eq, desc } from "drizzle-orm";
import { db } from "@/src/database/client";
import { jobs, sourceFetches, agentRuns, weatherSnapshots } from "@/src/database/schema";
import { env } from "@/src/config/env";

const DB_PATH = path.resolve(process.cwd(), /* turbopackIgnore: true */ env.DATABASE_PATH);
const MEDIA_DIR = path.resolve(process.cwd(), "data", "media");

export interface DiagnosticsInfo {
  databaseSizeBytes: number;
  mediaDirSizeBytes: number;
  jobCounts: Record<string, number>;
  lastSourceFetchAt: string | null;
  lastAgentRunAt: string | null;
  lastWeatherFetchAt: string | null;
  appVersion: string;
  nodeVersion: string;
}

function fileSize(p: string): number {
  return fs.existsSync(p) ? fs.statSync(p).size : 0;
}

function dirSize(dir: string): number {
  if (!fs.existsSync(dir)) return 0;
  let total = 0;
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, {
      withFileTypes: true,
      recursive: true,
    } as unknown as fs.ObjectEncodingOptions) as unknown as fs.Dirent[];
  } catch {
    return total;
  }
  for (const entry of entries) {
    const e = entry as unknown as fs.Dirent & { parentPath?: string; path?: string };
    if (e.isFile()) {
      const base = e.parentPath ?? e.path ?? dir;
      try {
        total += fs.statSync(path.join(base, e.name)).size;
      } catch {
        // Plik mógł zostać usunięty w trakcie skanowania — pomijamy.
      }
    }
  }
  return total;
}

export function getDiagnostics(): DiagnosticsInfo {
  const jobCountRows = db
    .select({ status: jobs.status, count: sql<number>`count(*)` })
    .from(jobs)
    .groupBy(jobs.status)
    .all();

  const jobCounts: Record<string, number> = {};
  for (const row of jobCountRows) jobCounts[row.status] = row.count;

  const lastFetch = db
    .select({ startedAt: sourceFetches.startedAt })
    .from(sourceFetches)
    .where(eq(sourceFetches.status, "sukces"))
    .orderBy(desc(sourceFetches.startedAt))
    .limit(1)
    .get();

  const lastAgentRun = db
    .select({ createdAt: agentRuns.createdAt })
    .from(agentRuns)
    .where(eq(agentRuns.status, "sukces"))
    .orderBy(desc(agentRuns.createdAt))
    .limit(1)
    .get();

  const lastWeather = db
    .select({ fetchedAt: weatherSnapshots.fetchedAt })
    .from(weatherSnapshots)
    .orderBy(desc(weatherSnapshots.fetchedAt))
    .limit(1)
    .get();

  const pkg = JSON.parse(fs.readFileSync(path.resolve(process.cwd(), "package.json"), "utf-8"));

  return {
    databaseSizeBytes: fileSize(DB_PATH),
    mediaDirSizeBytes: dirSize(MEDIA_DIR),
    jobCounts,
    lastSourceFetchAt: lastFetch?.startedAt ?? null,
    lastAgentRunAt: lastAgentRun?.createdAt ?? null,
    lastWeatherFetchAt: lastWeather?.fetchedAt ?? null,
    appVersion: pkg.version ?? "0.0.0",
    nodeVersion: process.version,
  };
}
