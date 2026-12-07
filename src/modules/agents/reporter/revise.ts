import { getSourceItemById } from "@/src/modules/sources/queries";
import { markSourceItemProcessed } from "@/src/modules/sources/mutations";
import { getArticleById } from "@/src/modules/articles/queries";
import { updateArticleFromAgentRevision, addArticleSource } from "@/src/modules/articles/mutations";
import { getProviderKey, recordUsage, selectProvider } from "@/src/providers/registry";
import { generateArticleUpdate } from "@/src/providers/gemini";
import { recordAgentRun } from "@/src/modules/agents/shared/agentRuns";
import { enqueue } from "@/src/queue/queue";
import { SourceItemNotFoundError } from "./generate";

export class ArticleNotFoundForRevisionError extends Error {
  constructor(articleId: number) {
    super(`Artykuł #${articleId} nie istnieje — nie można zastosować aktualizacji.`);
    this.name = "ArticleNotFoundForRevisionError";
  }
}

export interface ReporterReviseResult {
  articleId: number;
  agentRunId: number;
}

/**
 * Reporter AI — Etap V: zamiast tworzyć nowy artykuł dla informacji, która
 * dotyczy już opisanego zdarzenia (wykryte przez analizę podobieństwa w
 * `generate.ts`), łączy nowy fakt z istniejącym artykułem. Poprzednia treść
 * jest zawsze zachowywana jako wersja historyczna (prompt.md pkt 6: "Nie
 * wolno bez śladu nadpisywać wcześniejszych treści"). Po aktualizacji
 * materiał wraca do Redaktora AI do ponownej kontroli.
 */
export async function updateArticleFromSourceItem(articleId: number, sourceItemId: number): Promise<ReporterReviseResult> {
  const article = getArticleById(articleId);
  if (!article) {
    throw new ArticleNotFoundForRevisionError(articleId);
  }

  const sourceItem = getSourceItemById(sourceItemId);
  if (!sourceItem) {
    throw new SourceItemNotFoundError(sourceItemId);
  }

  const provider = selectProvider();
  const apiKey = getProviderKey(provider);

  const startedAt = Date.now();

  try {
    const { draft, estimatedTokens } = await generateArticleUpdate({
      apiKey,
      existingTitle: article.title,
      existingContent: article.content,
      newFactTitle: sourceItem.title,
      newFactSummary: sourceItem.summary,
      newFactLink: sourceItem.link,
    });

    const updated = updateArticleFromAgentRevision(article.id, {
      title: draft.title,
      lead: draft.lead,
      content: draft.content,
      seoTitle: draft.seoTitle,
      metaDescription: draft.metaDescription,
      keywords: draft.keywords,
      tagNames: draft.tagNames,
      updateNote: draft.updateNote,
    });

    addArticleSource(updated.id, {
      sourceItemId: sourceItem.id,
      label: sourceItem.title,
      url: sourceItem.link,
    });

    markSourceItemProcessed(sourceItem.id);
    recordUsage(provider.id, { requestCount: 1, tokenCount: estimatedTokens });
    enqueue({ type: "redaktor_review", data: { articleId: updated.id } });

    const agentRunId = recordAgentRun({
      agentType: "reporter",
      providerId: provider.id,
      articleId: updated.id,
      status: "sukces",
      inputSummary: `aktualizacja: ${sourceItem.title}`,
      outputSummary: draft.updateNote,
      durationMs: Date.now() - startedAt,
    });

    return { articleId: updated.id, agentRunId };
  } catch (error) {
    recordUsage(provider.id, { requestCount: 1, errorCount: 1 });
    recordAgentRun({
      agentType: "reporter",
      providerId: provider.id,
      articleId: article.id,
      status: "blad",
      inputSummary: `aktualizacja: ${sourceItem.title}`,
      errorMessage: error instanceof Error ? error.message : String(error),
      durationMs: Date.now() - startedAt,
    });
    throw error;
  }
}
