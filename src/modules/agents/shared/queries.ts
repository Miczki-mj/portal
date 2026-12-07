import { desc, eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { agentRuns, agentReviews, articles, providers } from "@/src/database/schema";

export function listRecentAgentRuns(limit = 30) {
  return db
    .select({
      id: agentRuns.id,
      agentType: agentRuns.agentType,
      status: agentRuns.status,
      inputSummary: agentRuns.inputSummary,
      outputSummary: agentRuns.outputSummary,
      errorMessage: agentRuns.errorMessage,
      durationMs: agentRuns.durationMs,
      createdAt: agentRuns.createdAt,
      providerName: providers.name,
      articleId: agentRuns.articleId,
    })
    .from(agentRuns)
    .leftJoin(providers, eq(agentRuns.providerId, providers.id))
    .orderBy(desc(agentRuns.createdAt))
    .limit(limit)
    .all();
}

export function listArticlesAwaitingAdmin() {
  return db
    .select({
      id: articles.id,
      title: articles.title,
      riskLevel: articles.riskLevel,
      updatedAt: articles.updatedAt,
    })
    .from(articles)
    .where(eq(articles.status, "oczekuje_na_administratora"))
    .orderBy(desc(articles.updatedAt))
    .all();
}

export function getLatestRunForAgentType(agentType: "reporter" | "redaktor") {
  return db
    .select()
    .from(agentRuns)
    .where(eq(agentRuns.agentType, agentType))
    .orderBy(desc(agentRuns.id))
    .get();
}

export function getLatestReviewForArticle(articleId: number) {
  return db
    .select()
    .from(agentReviews)
    .where(eq(agentReviews.articleId, articleId))
    .orderBy(desc(agentReviews.id))
    .get();
}
