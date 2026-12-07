import { claimNextJob, completeJob, failJob } from "@/src/queue/queue";
import type { ReporterGeneratePayload, ReporterRevisePayload } from "@/src/queue/types";
import { generateArticleFromSourceItem } from "./generate";
import { updateArticleFromSourceItem } from "./revise";
import { createNotification } from "@/src/modules/notifications/mutations";

/**
 * Pobiera i obsługuje jedno zadanie Reportera (generowanie nowego artykułu
 * lub aktualizacja istniejącego — Etap V) z kolejki. Zwraca false, gdy
 * kolejka jest pusta — worker ma wtedy przejść dalej.
 */
export async function processNextReporterJob(): Promise<boolean> {
  const job = claimNextJob(["reporter_generate", "reporter_revise"]);
  if (!job) return false;

  try {
    if (job.type === "reporter_generate") {
      const payload = job.payload as ReporterGeneratePayload;
      await generateArticleFromSourceItem(payload.sourceItemId);
    } else {
      const payload = job.payload as ReporterRevisePayload;
      await updateArticleFromSourceItem(payload.articleId, payload.sourceItemId);
    }
    completeJob(job.id);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    const exhausted = failJob(job.id, message);
    if (exhausted) {
      createNotification({
        type: "blad_agenta",
        title: "Reporter AI — zadanie zakończone błędem",
        message,
        link: "/admin/agents",
      });
    }
  }

  return true;
}
