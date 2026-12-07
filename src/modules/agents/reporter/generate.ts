import { getSourceItemById } from "@/src/modules/sources/queries";
import { markSourceItemProcessed } from "@/src/modules/sources/mutations";
import { createAgentArticle, addArticleSource } from "@/src/modules/articles/mutations";
import { getProviderKey, recordUsage, selectProvider } from "@/src/providers/registry";
import { generateArticleDraft } from "@/src/providers/gemini";
import { recordAgentRun } from "@/src/modules/agents/shared/agentRuns";
import { enqueue } from "@/src/queue/queue";
import { findSimilarArticle } from "@/src/modules/agents/dedup/similarity";
import { findMatchingMediaId } from "./matchImage";
import { attachFeaturedMedia } from "@/src/modules/media/mutations";
import { updateArticleFromSourceItem } from "./revise";
import { createNotification } from "@/src/modules/notifications/mutations";

export class SourceItemNotFoundError extends Error {
  constructor(sourceItemId: number) {
    super(`Element źródła #${sourceItemId} nie istnieje.`);
    this.name = "SourceItemNotFoundError";
  }
}

export interface ReporterGenerateResult {
  articleId: number;
  agentRunId: number;
}

/**
 * Reporter AI (prompt.md 4.1): analizuje jeden `source_item`, tworzy autorski
 * szkic artykułu i przekazuje go dalej (status "do_sprawdzenia") do kontroli
 * Redaktora Naczelnego AI. Nigdy nie publikuje samodzielnie i nie zmienia
 * reguł bezpieczeństwa — to rejestr dostawców (blokada płatnych operacji)
 * i Redaktor pozostają niezależne od tego modułu.
 */
export async function generateArticleFromSourceItem(sourceItemId: number): Promise<ReporterGenerateResult> {
  const sourceItem = getSourceItemById(sourceItemId);
  if (!sourceItem) {
    throw new SourceItemNotFoundError(sourceItemId);
  }

  // Etap V: zanim powstanie nowy artykuł, sprawdź czy to samo zdarzenie nie jest
  // już opisane — wtedy aktualizujemy istniejący materiał, a nie tworzymy duplikat
  // (warunek odbioru Etapu V: "nowe źródło... nie tworzy automatycznie powtórnego artykułu").
  const similar = findSimilarArticle({ title: sourceItem.title, summary: sourceItem.summary });
  if (similar) {
    return updateArticleFromSourceItem(similar.articleId, sourceItemId);
  }

  const provider = selectProvider();
  const apiKey = getProviderKey(provider);

  const startedAt = Date.now();

  try {
    const { draft, estimatedTokens } = await generateArticleDraft({
      apiKey,
      sourceTitle: sourceItem.title,
      sourceSummary: sourceItem.summary,
      sourceLink: sourceItem.link,
    });

    const article = createAgentArticle({
      title: draft.title,
      lead: draft.lead,
      content: draft.content,
      seoTitle: draft.seoTitle,
      metaDescription: draft.metaDescription,
      keywords: draft.keywords,
      authorLabel: "Opracowanie wlasne",
      tagNames: draft.tagNames,
      facebookPostDraft: draft.facebookPost,
    });

    addArticleSource(article.id, {
      sourceItemId: sourceItem.id,
      label: sourceItem.title,
      url: sourceItem.link,
    });

    // Etap VI: Reporter dopasowuje zdjęcie TYLKO z własnej biblioteki (nigdy z internetu).
    // Brak dopasowania = artykuł bez zdjęcia głównego do uzupełnienia przez administratora.
    const matchedMediaId = findMatchingMediaId(draft.suggestedImageQuery);
    if (matchedMediaId) {
      attachFeaturedMedia(article.id, matchedMediaId);
    }

    markSourceItemProcessed(sourceItem.id);
    recordUsage(provider.id, { requestCount: 1, tokenCount: estimatedTokens });
    enqueue({ type: "redaktor_review", data: { articleId: article.id } });

    createNotification({
      type: "nowy_artykul",
      title: "Nowy artykuł od Reportera AI",
      message: draft.title,
      link: `/admin/articles/${article.id}`,
    });

    const agentRunId = recordAgentRun({
      agentType: "reporter",
      providerId: provider.id,
      articleId: article.id,
      status: "sukces",
      inputSummary: sourceItem.title,
      outputSummary: draft.title,
      durationMs: Date.now() - startedAt,
    });

    return { articleId: article.id, agentRunId };
  } catch (error) {
    recordUsage(provider.id, { requestCount: 1, errorCount: 1 });
    recordAgentRun({
      agentType: "reporter",
      providerId: provider.id,
      status: "blad",
      inputSummary: sourceItem.title,
      errorMessage: error instanceof Error ? error.message : String(error),
      durationMs: Date.now() - startedAt,
    });
    throw error;
  }
}
