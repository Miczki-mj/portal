import {
  countDistinctSessions,
  listPopularArticles,
  listCategoryPerformance,
  listTrafficSources,
  getAverageReadTimeSeconds,
  getAgentEfficiency,
} from "@/src/modules/analytics/queries";
import { listAllAdsWithStats } from "@/src/modules/ads/queries";

const AGENT_LABELS: Record<string, string> = {
  reporter: "Reporter AI",
  redaktor: "Redaktor Naczelny AI",
};

export default async function AnalyticsPage() {
  const sessions = countDistinctSessions();
  const popularArticles = listPopularArticles();
  const categoryPerformance = listCategoryPerformance();
  const trafficSources = listTrafficSources();
  const avgReadTime = getAverageReadTimeSeconds();
  const agentEfficiency = getAgentEfficiency();
  const ads = listAllAdsWithStats();

  const totalImpressions = ads.reduce((sum, a) => sum + a.impressionCount, 0);
  const totalClicks = ads.reduce((sum, a) => sum + a.clickCount, 0);

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-semibold text-neutral-900">Analityka (ostatnie 30 dni)</h1>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded border border-neutral-200 bg-white p-4">
          <p className="text-2xl font-semibold text-neutral-900">{sessions}</p>
          <p className="text-xs text-neutral-500">Sesje (przybliżone)</p>
        </div>
        <div className="rounded border border-neutral-200 bg-white p-4">
          <p className="text-2xl font-semibold text-neutral-900">{avgReadTime ? Math.round(avgReadTime) : "—"}s</p>
          <p className="text-xs text-neutral-500">Śr. czas czytania</p>
        </div>
        <div className="rounded border border-neutral-200 bg-white p-4">
          <p className="text-2xl font-semibold text-neutral-900">{totalImpressions}</p>
          <p className="text-xs text-neutral-500">Wyświetlenia reklam</p>
        </div>
        <div className="rounded border border-neutral-200 bg-white p-4">
          <p className="text-2xl font-semibold text-neutral-900">{totalClicks}</p>
          <p className="text-xs text-neutral-500">Kliknięcia reklam</p>
        </div>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-neutral-700">Popularność artykułów</h2>
          <ul className="divide-y divide-neutral-100 rounded border border-neutral-200 bg-white">
            {popularArticles.map((a) => (
              <li key={a.articleId} className="flex items-center justify-between px-3 py-2 text-sm">
                <span className="truncate">{a.title}</span>
                <span className="text-xs text-neutral-500">{a.views} wyświetleń</span>
              </li>
            ))}
            {popularArticles.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-neutral-400">Brak danych.</li>
            ) : null}
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-neutral-700">Skuteczność kategorii</h2>
          <ul className="divide-y divide-neutral-100 rounded border border-neutral-200 bg-white">
            {categoryPerformance.map((c) => (
              <li key={c.categoryId} className="flex items-center justify-between px-3 py-2 text-sm">
                <span>{c.categoryName}</span>
                <span className="text-xs text-neutral-500">{c.views} wyświetleń</span>
              </li>
            ))}
            {categoryPerformance.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-neutral-400">Brak danych.</li>
            ) : null}
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-neutral-700">Źródła ruchu</h2>
          <ul className="divide-y divide-neutral-100 rounded border border-neutral-200 bg-white">
            {trafficSources.map((t, i) => (
              <li key={i} className="flex items-center justify-between px-3 py-2 text-sm">
                <span>{t.trafficSource ?? "nieznane"}</span>
                <span className="text-xs text-neutral-500">{t.views} wyświetleń</span>
              </li>
            ))}
            {trafficSources.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-neutral-400">Brak danych.</li>
            ) : null}
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-neutral-700">Efektywność agentów AI</h2>
          <ul className="divide-y divide-neutral-100 rounded border border-neutral-200 bg-white">
            {agentEfficiency.map((a) => (
              <li key={a.agentType} className="px-3 py-2 text-sm">
                <div className="flex items-center justify-between">
                  <span>{AGENT_LABELS[a.agentType] ?? a.agentType}</span>
                  <span className="text-xs text-neutral-500">
                    {(a.successRate * 100).toFixed(0)}% sukcesu, śr. {a.avgDurationMs ? Math.round(a.avgDurationMs) : "—"} ms
                  </span>
                </div>
              </li>
            ))}
            {agentEfficiency.length === 0 ? (
              <li className="px-3 py-6 text-center text-sm text-neutral-400">Brak danych.</li>
            ) : null}
          </ul>
        </section>
      </div>
    </div>
  );
}
