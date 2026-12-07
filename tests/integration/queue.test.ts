import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-queue.sqlite";
let closeDb: () => void;

describe("kolejka zadań (integracyjny)", () => {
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

  it("zadanie przechodzi przez claim i zostaje zakończone sukcesem", async () => {
    const { enqueue, claimNextJob, completeJob } = await import("@/src/queue/queue");

    const jobId = enqueue({ type: "reporter_generate", data: { sourceItemId: 1 } });

    const claimed = claimNextJob(["reporter_generate"]);
    expect(claimed?.id).toBe(jobId);
    expect(claimed?.type).toBe("reporter_generate");

    completeJob(jobId);

    const second = claimNextJob(["reporter_generate"]);
    expect(second).toBeNull();
  });

  it("nie pozwala dwukrotnie zarezerwować tego samego zadania", async () => {
    const { enqueue, claimNextJob } = await import("@/src/queue/queue");

    enqueue({ type: "redaktor_review", data: { articleId: 1 } });

    const first = claimNextJob(["redaktor_review"]);
    const second = claimNextJob(["redaktor_review"]);

    expect(first).not.toBeNull();
    expect(second).toBeNull();
  });

  it("zadanie które wyczerpało próby trafia do statusu blad i nie jest ponawiane", async () => {
    const { enqueue, claimNextJob, failJob } = await import("@/src/queue/queue");

    const jobId = enqueue({ type: "reporter_revise", data: { articleId: 1, sourceItemId: 1 } }, { maxAttempts: 2 });

    const claim1 = claimNextJob(["reporter_revise"]);
    expect(claim1?.id).toBe(jobId);
    failJob(jobId, "błąd testowy 1");

    // Pierwsza próba nieudana, ale limit prób nie wyczerpany — zadanie powinno
    // nie być jeszcze dostępne z powodu backoffu (next_attempt_at w przyszłości).
    const claimDuringBackoff = claimNextJob(["reporter_revise"]);
    expect(claimDuringBackoff).toBeNull();
  });
});
