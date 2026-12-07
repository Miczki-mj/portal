import { listAlertHistory } from "@/src/modules/alerts/queries";

export const dynamic = "force-dynamic";

const LEVEL_LABELS: Record<string, string> = {
  informacja: "Informacja",
  ostrzezenie: "Ostrzeżenie",
  alarm: "Alarm",
};

const STATUS_LABELS: Record<string, string> = {
  aktywny: "Aktywny",
  wygasly: "Wygasły",
  odwolany: "Odwołany",
};

export default async function AlertsPublicPage() {
  const alerts = listAlertHistory();

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-neutral-900">Alerty i ostrzeżenia</h1>
      <p className="text-sm text-neutral-500">
        Automatyczna publikacja dotyczy wyłącznie zweryfikowanych, oficjalnych komunikatów.
      </p>

      {alerts.length === 0 ? (
        <p className="text-sm text-neutral-500">Brak ogłoszonych alertów.</p>
      ) : (
        <ul className="space-y-2">
          {alerts.map((alert) => (
            <li key={alert.id} className="rounded border border-neutral-200 p-3">
              <div className="flex items-baseline justify-between gap-3">
                <p className="font-medium text-neutral-900">{alert.title}</p>
                <span className="text-xs text-neutral-500">
                  {LEVEL_LABELS[alert.level]} — {STATUS_LABELS[alert.status]}
                </span>
              </div>
              <p className="text-sm text-neutral-600">{alert.content}</p>
              <p className="text-xs text-neutral-500">
                Źródło: {alert.source} — opublikowano {new Date(alert.publishedAt).toLocaleString("pl-PL")}
              </p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
