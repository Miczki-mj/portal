import Link from "next/link";
import { listProviders } from "@/src/providers/registry";
import { listRecentAgentRuns, listArticlesAwaitingAdmin } from "@/src/modules/agents/shared/queries";
import { ProviderForm } from "./ProviderForm";
import { ProviderList } from "./ProviderList";

const AGENT_LABELS: Record<string, string> = {
  reporter: "Reporter AI",
  redaktor: "Redaktor Naczelny AI",
};

export default async function AgentsPage() {
  const providers = listProviders();
  const recentRuns = listRecentAgentRuns(30);
  const awaitingAdmin = listArticlesAwaitingAdmin();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-neutral-900">Agenci AI</h1>

      {awaitingAdmin.length > 0 ? (
        <div className="rounded border border-amber-200 bg-amber-50 p-3">
          <p className="text-sm font-medium text-amber-800">
            {awaitingAdmin.length} artykuł(ów) czeka na decyzję administratora (wysokie lub nieznane ryzyko).
          </p>
          <ul className="mt-1 space-y-0.5 text-xs text-amber-700">
            {awaitingAdmin.slice(0, 10).map((a) => (
              <li key={a.id}>
                <Link href={`/admin/articles/${a.id}`} className="underline">
                  {a.title}
                </Link>{" "}
                — ryzyko: {a.riskLevel ?? "nieznane"}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-neutral-700">Dostawcy AI</h2>
        <ProviderForm />
        <ProviderList providers={providers} />
      </div>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-neutral-700">Ostatnie przebiegi agentów</h2>
        <div className="overflow-x-auto rounded border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-3 py-2">Agent</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Wejście / wynik</th>
                <th className="px-3 py-2">Dostawca</th>
                <th className="px-3 py-2">Czas</th>
                <th className="px-3 py-2">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {recentRuns.map((run) => (
                <tr key={run.id}>
                  <td className="px-3 py-2">{AGENT_LABELS[run.agentType] ?? run.agentType}</td>
                  <td className="px-3 py-2">
                    <span className={run.status === "sukces" ? "text-green-700" : "text-red-600"}>
                      {run.status}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs text-neutral-500">
                    {run.inputSummary ?? "—"}
                    {run.outputSummary ? ` → ${run.outputSummary}` : ""}
                    {run.errorMessage ? ` — ${run.errorMessage}` : ""}
                  </td>
                  <td className="px-3 py-2 text-xs text-neutral-500">{run.providerName ?? "—"}</td>
                  <td className="px-3 py-2 text-xs text-neutral-500">{run.durationMs ?? "-"} ms</td>
                  <td className="px-3 py-2 text-xs text-neutral-500">
                    {new Date(run.createdAt).toLocaleString("pl-PL")}
                  </td>
                </tr>
              ))}
              {recentRuns.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-3 py-6 text-center text-sm text-neutral-400">
                    Brak jeszcze żadnych przebiegów agentów.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
