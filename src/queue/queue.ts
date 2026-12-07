import { and, asc, eq, inArray, lte } from "drizzle-orm";
import { db, sqlite } from "@/src/database/client";
import { jobAttempts, jobs } from "@/src/database/schema";
import type { EnqueueOptions, JobPayload, JobType } from "./types";

const DEFAULT_MAX_ATTEMPTS = 3;
const BASE_BACKOFF_MS = 30_000; // 30s, podwajane z każdą kolejną próbą

export interface ClaimedJob {
  id: number;
  type: JobType;
  payload: unknown;
  attempts: number;
  maxAttempts: number;
  sourceItemId: number | null;
  articleId: number | null;
}

export function enqueue(job: JobPayload, options: EnqueueOptions = {}): number {
  const row = db
    .insert(jobs)
    .values({
      type: job.type,
      payload: JSON.stringify(job.data),
      priority: options.priority ?? 100,
      maxAttempts: options.maxAttempts ?? DEFAULT_MAX_ATTEMPTS,
      sourceItemId: options.sourceItemId ?? null,
      articleId: options.articleId ?? null,
    })
    .returning({ id: jobs.id })
    .get();

  return row.id;
}

/**
 * Atomowo pobiera i rezerwuje najstarsze gotowe zadanie wybranego typu.
 * Transakcja zapewnia, że dwa równoległe wywołania nigdy nie pobiorą tego samego joba.
 */
export function claimNextJob(allowedTypes: JobType[]): ClaimedJob | null {
  return sqlite.transaction(() => {
    const now = new Date().toISOString();

    const candidate = db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.status, "oczekuje"),
          inArray(jobs.type, allowedTypes),
          lte(jobs.nextAttemptAt, now)
        )
      )
      .orderBy(asc(jobs.priority), asc(jobs.nextAttemptAt))
      .limit(1)
      .get();

    if (!candidate) return null;

    db.update(jobs)
      .set({ status: "w_trakcie", updatedAt: sqlNow() })
      .where(eq(jobs.id, candidate.id))
      .run();

    db.insert(jobAttempts)
      .values({
        jobId: candidate.id,
        attemptNumber: candidate.attempts + 1,
        status: "w_trakcie",
      })
      .run();

    return {
      id: candidate.id,
      type: candidate.type,
      payload: JSON.parse(candidate.payload),
      attempts: candidate.attempts,
      maxAttempts: candidate.maxAttempts,
      sourceItemId: candidate.sourceItemId,
      articleId: candidate.articleId,
    } satisfies ClaimedJob;
  })();
}

export function completeJob(jobId: number): void {
  sqlite.transaction(() => {
    db.update(jobs)
      .set({ status: "sukces", updatedAt: sqlNow(), attempts: sqlIncrement(jobId) })
      .where(eq(jobs.id, jobId))
      .run();

    closeLatestAttempt(jobId, "sukces", null);
  })();
}

/** Zwraca true, gdy zadanie wyczerpało próby i trafiło do statusu "blad" (bez dalszego ponawiania). */
export function failJob(jobId: number, errorMessage: string): boolean {
  return sqlite.transaction(() => {
    const job = db.select().from(jobs).where(eq(jobs.id, jobId)).get();
    if (!job) return false;

    const attempts = job.attempts + 1;
    const exhausted = attempts >= job.maxAttempts;

    db.update(jobs)
      .set({
        status: exhausted ? "blad" : "oczekuje",
        attempts,
        lastError: errorMessage,
        updatedAt: sqlNow(),
        nextAttemptAt: exhausted
          ? job.nextAttemptAt
          : new Date(Date.now() + BASE_BACKOFF_MS * 2 ** (attempts - 1)).toISOString(),
      })
      .where(eq(jobs.id, jobId))
      .run();

    closeLatestAttempt(jobId, "blad", errorMessage);
    return exhausted;
  })();
}

function closeLatestAttempt(jobId: number, status: "sukces" | "blad", errorMessage: string | null) {
  const latest = db
    .select()
    .from(jobAttempts)
    .where(eq(jobAttempts.jobId, jobId))
    .orderBy(asc(jobAttempts.attemptNumber))
    .all()
    .at(-1);

  if (!latest) return;

  db.update(jobAttempts)
    .set({ status, finishedAt: sqlNow(), errorMessage })
    .where(eq(jobAttempts.id, latest.id))
    .run();
}

function sqlIncrement(jobId: number): number {
  const job = db.select().from(jobs).where(eq(jobs.id, jobId)).get();
  return (job?.attempts ?? 0) + 1;
}

function sqlNow(): string {
  return new Date().toISOString();
}
