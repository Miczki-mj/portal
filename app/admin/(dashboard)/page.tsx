import Link from "next/link";
import { listArticlesForKanban } from "@/src/modules/articles/queries";
import { ARTICLE_STATUSES } from "@/src/database/schema";
import { getLatestRunForAgentType } from "@/src/modules/agents/shared/queries";
import { listProviderUsageToday } from "@/src/providers/registry";

const STATUS_LABELS: Record<string, string> = {
  nowe: "Nowe",
  w_opracowaniu: "W opracowaniu",
  do_sprawdzenia: "Do sprawdzenia",
  do_poprawy: "Do poprawy",
  oczekuje_na_administratora: "Oczekuje na administratora",
  zaplanowane: "Zaplanowane",
  opublikowane: "Opublikowane",
  odrzucone: "Odrzucone",
};

export default async function AdminDashboardPage() {
  const articles = listArticlesForKanban();
  const counts = Object.fromEntries(
    ARTICLE_STATUSES.map((status) => [status, articles.filter((a) => a.status === status).length])
  );

  const reporterRun = getLatestRunForAgentType("reporter");
  const redaktorRun = getLatestRunForAgentType("redaktor");
  const usageToday = listProviderUsageToday();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-neutral-900">Pulpit administratora</h1>
        <Link
          href="/admin/articles/new"
          className="rounded bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          + Nowy artykuł
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {ARTICLE_STATUSES.map((status) => (
          <div key={status} className="rounded border border-neutral-200 bg-white p-4">
            <p className="text-2xl font-semibold text-neutral-900">{counts[status]}</p>
            <p className="text-xs text-neutral-500">{STATUS_LABELS[status]}</p>
          </div>
        ))}
      </div>

      <p className="text-sm text-neutral-600">
        Łącznie artykułów: <strong>{articles.length}</strong>. Przejdź do{" "}
        <Link href="/admin/articles" className="underline">
          kolejki redakcyjnej
        </Link>{" "}
        aby zarządzać statusami.
      </p>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded border border-neutral-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-neutral-500">Stan Reporter AI</p>
          <p className="mt-1 text-sm text-neutral-800">
            {reporterRun ? (
              <>
                Ostatni przebieg:{" "}
                <span className={reporterRun.status === "sukces" ? "text-green-700" : "text-red-600"}>
                  {reporterRun.status}
                </span>{" "}
                ({new Date(reporterRun.createdAt).toLocaleString("pl-PL")})
              </>
            ) : (
              "Brak jeszcze żadnego przebiegu."
            )}
          </p>
        </div>
        <div className="rounded border border-neutral-200 bg-white p-4">
          <p className="text-xs font-semibold uppercase text-neutral-500">Stan Redaktora AI</p>
          <p className="mt-1 text-sm text-neutral-800">
            {redaktorRun ? (
              <>
                Ostatni przebieg:{" "}
                <span className={redaktorRun.status === "sukces" ? "text-green-700" : "text-red-600"}>
                  {redaktorRun.status}
                </span>{" "}
                ({new Date(redaktorRun.createdAt).toLocaleString("pl-PL")})
              </>
            ) : (
              "Brak jeszcze żadnego przebiegu."
            )}
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold uppercase text-neutral-500">Wykorzystanie limitów API (dzisiaj)</p>
        <div className="overflow-x-auto rounded border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-3 py-2">Dostawca</th>
                <th className="px-3 py-2">Zapytania / limit</th>
                <th className="px-3 py-2">Błędy</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {usageToday.map((u) => (
                <tr key={u.providerId}>
                  <td className="px-3 py-2">{u.providerName}</td>
                  <td className="px-3 py-2 text-xs text-neutral-500">
                    {u.requestCount} / {u.dailyLimit ?? "∞"}
                  </td>
                  <td className="px-3 py-2 text-xs text-neutral-500">{u.errorCount}</td>
                </tr>
              ))}
              {usageToday.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-3 py-6 text-center text-sm text-neutral-400">
                    Brak skonfigurowanych dostawców AI.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
        <Link href="/admin/agents" className="text-sm underline">
          Zarządzaj agentami AI
        </Link>
      </div>
    </div>
  );
}
