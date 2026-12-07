import { and, avg, count, desc, eq, gte, sql } from "drizzle-orm";
import { db } from "@/src/database/client";
import { analyticsEvents, articles, categories, agentRuns } from "@/src/database/schema";

function sinceDate(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

export function countDistinctSessions(days = 30): number {
  const rows = db
    .select({ sessionId: analyticsEvents.sessionId })
    .from(analyticsEvents)
    .where(and(eq(analyticsEvents.eventType, "page_view"), gte(analyticsEvents.occurredAt, sinceDate(days))))
    .all();

  return new Set(rows.map((r) => r.sessionId)).size;
}

export function listPopularArticles(days = 30, limit = 10) {
  return db
    .select({
      articleId: analyticsEvents.articleId,
      title: articles.title,
      views: count(),
    })
    .from(analyticsEvents)
    .innerJoin(articles, eq(analyticsEvents.articleId, articles.id))
    .where(and(eq(analyticsEvents.eventType, "page_view"), gte(analyticsEvents.occurredAt, sinceDate(days))))
    .groupBy(analyticsEvents.articleId)
    .orderBy(desc(count()))
    .limit(limit)
    .all();
}

export function listCategoryPerformance(days = 30) {
  return db
    .select({
      categoryId: analyticsEvents.categoryId,
      categoryName: categories.name,
      views: count(),
    })
    .from(analyticsEvents)
    .innerJoin(categories, eq(analyticsEvents.categoryId, categories.id))
    .where(and(eq(analyticsEvents.eventType, "page_view"), gte(analyticsEvents.occurredAt, sinceDate(days))))
    .groupBy(analyticsEvents.categoryId)
    .orderBy(desc(count()))
    .all();
}

export function listTrafficSources(days = 30) {
  return db
    .select({
      trafficSource: analyticsEvents.trafficSource,
      views: count(),
    })
    .from(analyticsEvents)
    .where(and(eq(analyticsEvents.eventType, "page_view"), gte(analyticsEvents.occurredAt, sinceDate(days))))
    .groupBy(analyticsEvents.trafficSource)
    .orderBy(desc(count()))
    .all();
}

export function getAverageReadTimeSeconds(days = 30): number | null {
  const row = db
    .select({ avgSeconds: avg(analyticsEvents.value) })
    .from(analyticsEvents)
    .where(and(eq(analyticsEvents.eventType, "read_time"), gte(analyticsEvents.occurredAt, sinceDate(days))))
    .get();

  return row?.avgSeconds ? Number(row.avgSeconds) : null;
}

/** Efektywność agentów AI (prompt.md pkt 19) — reużycie agent_runs z Etapu IV. */
export function getAgentEfficiency(days = 30) {
  const rows = db
    .select({
      agentType: agentRuns.agentType,
      total: count(),
      successCount: sql<number>`sum(case when ${agentRuns.status} = 'sukces' then 1 else 0 end)`,
      avgDurationMs: avg(agentRuns.durationMs),
    })
    .from(agentRuns)
    .where(gte(agentRuns.createdAt, sinceDate(days)))
    .groupBy(agentRuns.agentType)
    .all();

  return rows.map((r) => ({
    agentType: r.agentType,
    total: r.total,
    successCount: r.successCount,
    successRate: r.total > 0 ? r.successCount / r.total : 0,
    avgDurationMs: r.avgDurationMs ? Number(r.avgDurationMs) : null,
  }));
}
