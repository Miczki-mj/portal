"use client";

import { useTransition } from "react";
import { revokeAlertAction } from "./actions";

interface AlertItem {
  id: number;
  title: string;
  content: string;
  level: string;
  source: string;
  status: string;
  publishedAt: string;
  expiresAt: string;
}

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

export function AlertHistoryList({ alerts }: { alerts: AlertItem[] }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-2">
      {alerts.map((alert) => (
        <div key={alert.id} className="rounded border border-neutral-200 bg-white p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-medium text-neutral-900">
                {alert.title}{" "}
                <span
                  className={`ml-1 rounded px-1.5 py-0.5 text-xs ${
                    alert.level === "alarm"
                      ? "bg-red-100 text-red-700"
                      : alert.level === "ostrzezenie"
                        ? "bg-amber-100 text-amber-700"
                        : "bg-neutral-200 text-neutral-600"
                  }`}
                >
                  {LEVEL_LABELS[alert.level]}
                </span>
              </p>
              <p className="text-sm text-neutral-700">{alert.content}</p>
              <p className="text-xs text-neutral-500">
                Źródło: {alert.source} — opublikowano {new Date(alert.publishedAt).toLocaleString("pl-PL")} —
                wygasa {new Date(alert.expiresAt).toLocaleString("pl-PL")}
              </p>
            </div>
            <span className="shrink-0 rounded bg-neutral-100 px-2 py-0.5 text-xs text-neutral-600">
              {STATUS_LABELS[alert.status]}
            </span>
          </div>
          {alert.status === "aktywny" ? (
            <button
              disabled={isPending}
              onClick={() => startTransition(() => revokeAlertAction(alert.id))}
              className="mt-2 rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
            >
              Odwołaj
            </button>
          ) : null}
        </div>
      ))}
      {alerts.length === 0 ? <p className="text-sm text-neutral-400">Brak alertów.</p> : null}
    </div>
  );
}
