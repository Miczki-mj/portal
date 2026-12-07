import { db } from "@/src/database/client";
import { agentReviews } from "@/src/database/schema";
import { getArticleById, findDuplicateArticleByTitle, listArticleVersions } from "@/src/modules/articles/queries";
import { applyRedaktorDecision as applyDecision } from "@/src/modules/articles/mutations";
import { classifyArticleRisk } from "@/src/modules/agents/risk/classify";
import { detectCasualtyContradiction } from "./contradiction";
import { recordAgentRun } from "@/src/modules/agents/shared/agentRuns";
import { createNotification } from "@/src/modules/notifications/mutations";
import { preparePostForArticle, maybeAutoPublishToFacebook } from "@/src/modules/facebook/service";

export class ArticleNotFoundError extends Error {
  constructor(articleId: number) {
    super(`Artykuł #${articleId} nie istnieje.`);
    this.name = "ArticleNotFoundError";
  }
}

export type AgentReviewDecision =
  | "akceptacja"
  | "do_poprawy"
  | "ponowna_kontrola"
  | "odrzucenie"
  | "do_administratora";

export interface RedaktorReviewResult {
  decision: AgentReviewDecision;
  riskLevel: "niskie" | "wysokie" | "nieznane";
  reasoning: string;
  agentReviewId: number;
}

/**
 * Redaktor Naczelny AI (prompt.md 4.2): niezależna kontrola materiału
 * przygotowanego przez Reportera. Na tym etapie wykonuje prosty check
 * duplikatów (dokładny tytuł — pełna analiza podobieństwa to Etap V) oraz
 * klasyfikację ryzyka (4.3), która decyduje o dalszej ścieżce:
 * niskie ryzyko → automatyczna publikacja, wysokie/nieznane → administrator.
 */
export async function reviewArticle(articleId: number): Promise<RedaktorReviewResult> {
  const article = getArticleById(articleId);
  if (!article) {
    throw new ArticleNotFoundError(articleId);
  }

  const startedAt = Date.now();

  const duplicate = findDuplicateArticleByTitle(article.title, article.id);
  if (duplicate) {
    const riskLevel = classifyArticleRisk(article).level;
    const reasoning = `Odrzucono: wykryto istniejący artykuł o identycznym tytule (#${duplicate.id}). Powtarzanie istniejących artykułów jest niedozwolone.`;

    applyDecision(article.id, { status: "odrzucone", riskLevel, requiresAdminApproval: false });

    const agentRunId = recordAgentRun({
      agentType: "redaktor",
      articleId: article.id,
      status: "sukces",
      inputSummary: article.title,
      outputSummary: "odrzucenie (duplikat)",
      durationMs: Date.now() - startedAt,
    });

    const agentReviewId = saveReview(article.id, agentRunId, "odrzucenie", riskLevel, reasoning, ["duplikat_tytulu"]);
    return { decision: "odrzucenie", riskLevel, reasoning, agentReviewId };
  }

  // Etap V — obsługa sprzecznych informacji: jeśli artykuł był już wcześniej
  // zaktualizowany (ma poprzednią wersję) i nowe dane są sprzeczne co do
  // liczby ofiar/rannych, materiał zawsze idzie do administratora.
  const previousVersion = listArticleVersions(article.id)[0];
  if (previousVersion) {
    const contradiction = detectCasualtyContradiction(previousVersion.content, article.content);
    if (contradiction.hasContradiction) {
      const reasoning = `Wykryto sprzeczne informacje między wersjami artykułu: ${contradiction.details}`;

      applyDecision(article.id, { status: "oczekuje_na_administratora", riskLevel: "wysokie", requiresAdminApproval: true });

      const agentRunId = recordAgentRun({
        agentType: "redaktor",
        articleId: article.id,
        status: "sukces",
        inputSummary: article.title,
        outputSummary: "do_administratora (sprzeczne informacje)",
        durationMs: Date.now() - startedAt,
      });

      const agentReviewId = saveReview(article.id, agentRunId, "do_administratora", "wysokie", reasoning, [
        "sprzecznosc_danych",
      ]);

      notifyPendingApproval(article.id, article.title);
      return { decision: "do_administratora", riskLevel: "wysokie", reasoning, agentReviewId };
    }
  }

  const classification = classifyArticleRisk(article);

  if (classification.level === "niskie") {
    applyDecision(article.id, { status: "opublikowane", riskLevel: "niskie", requiresAdminApproval: false });

    const agentRunId = recordAgentRun({
      agentType: "redaktor",
      articleId: article.id,
      status: "sukces",
      inputSummary: article.title,
      outputSummary: "akceptacja (niskie ryzyko, publikacja automatyczna)",
      durationMs: Date.now() - startedAt,
    });

    const agentReviewId = saveReview(
      article.id,
      agentRunId,
      "akceptacja",
      "niskie",
      classification.reasoning,
      classification.matchedKeywords
    );

    const post = preparePostForArticle(article.id);
    if (post) {
      await maybeAutoPublishToFacebook(post.id);
    }

    return { decision: "akceptacja", riskLevel: "niskie", reasoning: classification.reasoning, agentReviewId };
  }

  // Wysokie ryzyko lub nieznane — zawsze do człowieka, nigdy automatyczna publikacja.
  applyDecision(article.id, {
    status: "oczekuje_na_administratora",
    riskLevel: classification.level,
    requiresAdminApproval: true,
  });

  const agentRunId = recordAgentRun({
    agentType: "redaktor",
    articleId: article.id,
    status: "sukces",
    inputSummary: article.title,
    outputSummary: `do_administratora (${classification.level})`,
    durationMs: Date.now() - startedAt,
  });

  const agentReviewId = saveReview(
    article.id,
    agentRunId,
    "do_administratora",
    classification.level,
    classification.reasoning,
    classification.matchedKeywords
  );

  notifyPendingApproval(article.id, article.title);

  return {
    decision: "do_administratora",
    riskLevel: classification.level,
    reasoning: classification.reasoning,
    agentReviewId,
  };
}

function notifyPendingApproval(articleId: number, title: string): void {
  createNotification({
    type: "do_zatwierdzenia",
    title: "Materiał czeka na akceptację administratora",
    message: title,
    link: `/admin/articles/${articleId}`,
  });
}

function saveReview(
  articleId: number,
  agentRunId: number,
  decision: AgentReviewDecision,
  riskLevel: "niskie" | "wysokie" | "nieznane",
  reasoning: string,
  issues: string[]
): number {
  const row = db
    .insert(agentReviews)
    .values({
      articleId,
      agentRunId,
      decision,
      riskLevel,
      reasoning,
      issues: JSON.stringify(issues),
    })
    .returning({ id: agentReviews.id })
    .get();

  return row.id;
}
