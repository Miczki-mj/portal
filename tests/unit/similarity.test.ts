import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";
import type { jaccardSimilarity as JaccardFn } from "@/src/modules/agents/dedup/similarity";

const TEST_DB_PATH = "./data/database/test-similarity.sqlite";
let jaccardSimilarity: typeof JaccardFn;
let closeDb: () => void;

describe("jaccardSimilarity", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET ??= "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH ??= TEST_DB_PATH;
    ({ jaccardSimilarity } = await import("@/src/modules/agents/dedup/similarity"));
    const { sqlite } = await import("@/src/database/client");
    closeDb = () => sqlite.close();
  });

  afterAll(() => {
    closeDb();
    const full = path.resolve(process.cwd(), TEST_DB_PATH);
    for (const suffix of ["", "-wal", "-shm"]) {
      if (fs.existsSync(full + suffix)) fs.rmSync(full + suffix);
    }
  });

  it("zwraca 1 dla identycznych zbiorów", () => {
    const a = new Set(["objazdy", "centrum", "remont"]);
    expect(jaccardSimilarity(a, new Set(a))).toBe(1);
  });

  it("zwraca 0 dla zbiorów bez przecięcia", () => {
    expect(jaccardSimilarity(new Set(["objazdy"]), new Set(["festyn"]))).toBe(0);
  });

  it("zwraca 0 dla pustego zbioru", () => {
    expect(jaccardSimilarity(new Set(), new Set(["objazdy"]))).toBe(0);
  });

  it("liczy częściowe przecięcie proporcjonalnie", () => {
    const a = new Set(["objazdy", "centrum", "remont", "ulica"]);
    const b = new Set(["objazdy", "centrum", "festyn"]);
    // przeciecie: objazdy, centrum = 2; unia: 5 elementow -> 2/5
    expect(jaccardSimilarity(a, b)).toBeCloseTo(0.4);
  });
});
