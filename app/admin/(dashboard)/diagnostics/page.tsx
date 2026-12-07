import { getDiagnostics } from "@/src/modules/diagnostics/queries";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(iso: string | null): string {
  return iso ? new Date(iso).toLocaleString("pl-PL") : "—";
}

export default function DiagnosticsPage() {
  const info = getDiagnostics();

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-6 py-8">
      <h1 className="text-xl font-semibold text-neutral-900">Diagnostyka</h1>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded border border-neutral-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-medium text-neutral-500">Rozmiar danych</h2>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-600">Baza danych</dt>
              <dd>{formatBytes(info.databaseSizeBytes)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-600">Biblioteka zdjęć</dt>
              <dd>{formatBytes(info.mediaDirSizeBytes)}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded border border-neutral-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-medium text-neutral-500">Kolejka zadań</h2>
          <dl className="space-y-1 text-sm">
            {["oczekuje", "w_trakcie", "sukces", "blad", "odlozone"].map((status) => (
              <div key={status} className="flex justify-between">
                <dt className="text-neutral-600">{status}</dt>
                <dd>{info.jobCounts[status] ?? 0}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded border border-neutral-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-medium text-neutral-500">Ostatnie udane cykle</h2>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-600">Monitoring źródeł</dt>
              <dd>{formatDate(info.lastSourceFetchAt)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-600">Agenci AI</dt>
              <dd>{formatDate(info.lastAgentRunAt)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-600">Pogoda</dt>
              <dd>{formatDate(info.lastWeatherFetchAt)}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded border border-neutral-200 bg-white p-4">
          <h2 className="mb-2 text-sm font-medium text-neutral-500">Wersja</h2>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-neutral-600">Aplikacja</dt>
              <dd>{info.appVersion}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-600">Node.js</dt>
              <dd>{info.nodeVersion}</dd>
            </div>
          </dl>
        </div>
      </div>
    </div>
  );
}
