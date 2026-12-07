import type { JOB_STATUSES, JOB_TYPES } from "@/src/database/schema";

export type JobType = (typeof JOB_TYPES)[number];
export type JobStatus = (typeof JOB_STATUSES)[number];

export interface EnqueueOptions {
  priority?: number;
  sourceItemId?: number;
  articleId?: number;
  maxAttempts?: number;
}

export interface ReporterGeneratePayload {
  sourceItemId: number;
}

export interface ReporterRevisePayload {
  articleId: number;
  sourceItemId: number;
}

export interface RedaktorReviewPayload {
  articleId: number;
}

export type JobPayload =
  | { type: "reporter_generate"; data: ReporterGeneratePayload }
  | { type: "reporter_revise"; data: ReporterRevisePayload }
  | { type: "redaktor_review"; data: RedaktorReviewPayload };
