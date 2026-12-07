import { listSources, listRecentFetches } from "@/src/modules/sources/queries";
import { SourceForm } from "./SourceForm";
import { SourceList } from "./SourceList";

export default async function SourcesPage() {
  const sources = listSources();
  const recentFetches = listRecentFetches(20);
  const errorFetches = recentFetches.filter((f) => f.status === "blad");

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-neutral-900">Monitoring źródeł</h1>

      {errorFetches.length > 0 ? (
        <div className="rounded border border-red-200 bg-red-50 p-3">
          <p className="text-sm font-medium text-red-800">
            Alerty: {errorFetches.length} nieudanych pobrań w ostatniej historii.
          </p>
          <ul className="mt-1 space-y-0.5 text-xs text-red-700">
            {errorFetches.slice(0, 5).map((f) => (
              <li key={f.id}>
                {f.sourceName} — {f.errorMessage} ({new Date(f.startedAt).toLocaleString("pl-PL")})
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <SourceForm />
      <SourceList sources={sources} />

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-neutral-700">Historia pobrań</h2>
        <div className="overflow-x-auto rounded border border-neutral-200 bg-white">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase text-neutral-500">
              <tr>
                <th className="px-3 py-2">Źródło</th>
                <th className="px-3 py-2">Status</th>
                <th className="px-3 py-2">Znaleziono / nowe</th>
                <th className="px-3 py-2">Czas</th>
                <th className="px-3 py-2">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {recentFetches.map((f) => (
                <tr key={f.id}>
                  <td className="px-3 py-2">{f.sourceName}</td>
                  <td className="px-3 py-2">
                    <span
                      className={
                        f.status === "blad"
                          ? "text-red-600"
                          : f.status === "sukces"
                            ? "text-green-700"
                            : "text-neutral-500"
                      }
                    >
                      {f.status}
                      {f.errorMessage ? ` — ${f.errorMessage}` : ""}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-xs text-neutral-500">
                    {f.itemsFound} / {f.newItems}
                  </td>
                  <td className="px-3 py-2 text-xs text-neutral-500">{f.durationMs ?? "-"} ms</td>
                  <td className="px-3 py-2 text-xs text-neutral-500">
                    {new Date(f.startedAt).toLocaleString("pl-PL")}
                  </td>
                </tr>
              ))}
              {recentFetches.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-sm text-neutral-400">
                    Brak historii pobrań.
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
