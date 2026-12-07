import { claimNextJob, completeJob, failJob } from "@/src/queue/queue";
import type { RedaktorReviewPayload } from "@/src/queue/types";
import { reviewArticle } from "./review";
import { createNotification } from "@/src/modules/notifications/mutations";

/** Pobiera i obsługuje jedno zadanie typu "redaktor_review" z kolejki. */
export async function processNextRedaktorJob(): Promise<boolean> {
  const job = claimNextJob(["redaktor_review"]);
  if (!job) return false;

  try {
    const payload = job.payload as RedaktorReviewPayload;
    await reviewArticle(payload.articleId);
    completeJob(job.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const exhausted = failJob(job.id, message);
    if (exhausted) {
      createNotification({
        type: "blad_agenta",
        title: "Redaktor Naczelny AI — zadanie zakończone błędem",
        message,
        link: "/admin/agents",
      });
    }
  }

  return true;
}
