import { listBackups } from "@/src/modules/backups/backup";
import { CreateBackupButton, RestoreBackupForm } from "./BackupActions";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function BackupsPage() {
  const backups = listBackups();

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-6 py-8">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold text-neutral-900">Backup</h1>
        <p className="text-sm text-neutral-600">
          Backup ręczny na żądanie — baza danych, biblioteka zdjęć i `.env.example`
          pakowane do jednego archiwum ZIP.
        </p>
      </div>

      <CreateBackupButton />

      <div className="rounded border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-neutral-200 text-left text-neutral-500">
              <th className="px-4 py-2">Plik</th>
              <th className="px-4 py-2">Data</th>
              <th className="px-4 py-2">Rozmiar</th>
              <th className="px-4 py-2">Zawartość</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {backups.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-neutral-500">
                  Brak backupów.
                </td>
              </tr>
            ) : (
              backups.map((b) => (
                <tr key={b.filename} className="border-b border-neutral-100">
                  <td className="px-4 py-2 font-mono text-xs">{b.filename}</td>
                  <td className="px-4 py-2 text-neutral-600">
                    {new Date(b.createdAt).toLocaleString("pl-PL")}
                  </td>
                  <td className="px-4 py-2 text-neutral-600">{formatBytes(b.sizeBytes)}</td>
                  <td className="px-4 py-2 text-neutral-600">
                    {b.manifest
                      ? b.manifest.items.map((i) => `${i.name} (${formatBytes(i.sizeBytes)})`).join(", ")
                      : "—"}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <a
                        href={`/api/backups/${b.filename}`}
                        className="rounded border border-neutral-300 px-2 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-100"
                      >
                        Pobierz
                      </a>
                      <RestoreBackupForm filename={b.filename} />
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
