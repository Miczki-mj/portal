import { processNextReporterJob } from "@/src/modules/agents/reporter/processJob";
import { processNextRedaktorJob } from "@/src/modules/agents/redaktor/processJob";

/**
 * Obsługuje maksymalnie jedno zadanie agentów AI na wywołanie, zgodnie z
 * ograniczeniem równoległości z prompt.md ("Kolejka zadań") — komputer
 * z 8 GB RAM nie powinien przetwarzać wielu zadań AI naraz. Kolejność
 * zgodna z planem: najpierw dokończenie recenzji (redaktor_review), potem
 * nowe generowanie (reporter_generate), żeby artykuły nie czekały w kolejce
 * dłużej niż muszą.
 */
export async function runAgentCycleTick(): Promise<void> {
  const handledRedaktor = await processNextRedaktorJob();
  if (handledRedaktor) return;

  await processNextReporterJob();
}
