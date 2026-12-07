import { db } from "@/src/database/client";
import { agentRuns } from "@/src/database/schema";

export interface RecordAgentRunInput {
  agentType: "reporter" | "redaktor";
  jobId?: number | null;
  providerId?: number | null;
  articleId?: number | null;
  status: "sukces" | "blad";
  inputSummary?: string | null;
  outputSummary?: string | null;
  errorMessage?: string | null;
  durationMs?: number | null;
  estimatedCost?: number;
}

export function recordAgentRun(input: RecordAgentRunInput): number {
  const row = db
    .insert(agentRuns)
    .values({
      agentType: input.agentType,
      jobId: input.jobId ?? null,
      providerId: input.providerId ?? null,
      articleId: input.articleId ?? null,
      status: input.status,
      inputSummary: input.inputSummary ?? null,
      outputSummary: input.outputSummary ?? null,
      errorMessage: input.errorMessage ?? null,
      durationMs: input.durationMs ?? null,
      estimatedCost: input.estimatedCost ?? 0,
    })
    .returning({ id: agentRuns.id })
    .get();

  return row.id;
}
