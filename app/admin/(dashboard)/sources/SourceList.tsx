"use client";

import { useTransition } from "react";
import {
  toggleSourceStatusAction,
  removeSourceAction,
  fetchNowAction,
  toggleAutoApproveEventsAction,
  toggleCrisisSourceAction,
} from "./actions";

interface Source {
  id: number;
  name: string;
  url: string;
  type: string;
  status: string;
  lastFetchedAt: string | null;
  lastSuccessAt: string | null;
  consecutiveErrors: number;
  isTestData: boolean;
  autoApproveEvents: boolean;
  isCrisisSource: boolean;
}

export function SourceList({ sources }: { sources: Source[] }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="overflow-x-auto rounded border border-neutral-200 bg-white">
      <table className="w-full text-sm">
        <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase text-neutral-500">
          <tr>
            <th className="px-3 py-2">Nazwa</th>
            <th className="px-3 py-2">Typ</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Ostatnie pobranie</th>
            <th className="px-3 py-2">Błędy pod rząd</th>
            <th className="px-3 py-2">Zatwierdzone źródło</th>
            <th className="px-3 py-2">Akcje</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {sources.map((source) => (
            <tr key={source.id}>
              <td className="px-3 py-2">
                <div className="font-medium text-neutral-900">{source.name}</div>
                <div className="text-xs text-neutral-500">{source.url}</div>
              </td>
              <td className="px-3 py-2">{source.type === "rss" ? "RSS" : "Strona WWW"}</td>
              <td className="px-3 py-2">
                <span
                  className={`rounded px-2 py-0.5 text-xs ${
                    source.status === "aktywne"
                      ? "bg-green-100 text-green-700"
                      : source.status === "wstrzymane"
                        ? "bg-neutral-200 text-neutral-600"
                        : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {source.status}
                </span>
              </td>
              <td className="px-3 py-2 text-xs text-neutral-500">
                {source.lastFetchedAt ? new Date(source.lastFetchedAt).toLocaleString("pl-PL") : "nigdy"}
              </td>
              <td className="px-3 py-2">
                {source.consecutiveErrors > 0 ? (
                  <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">
                    {source.consecutiveErrors}
                  </span>
                ) : (
                  <span className="text-xs text-neutral-400">0</span>
                )}
              </td>
              <td className="space-y-1 px-3 py-2 text-xs">
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={source.autoApproveEvents}
                    disabled={isPending}
                    onChange={(e) => startTransition(() => toggleAutoApproveEventsAction(source.id, e.target.checked))}
                  />
                  Auto-zatwierdzaj wydarzenia
                </label>
                <label className="flex items-center gap-1">
                  <input
                    type="checkbox"
                    checked={source.isCrisisSource}
                    disabled={isPending}
                    onChange={(e) => startTransition(() => toggleCrisisSourceAction(source.id, e.target.checked))}
                  />
                  Oficjalne źródło kryzysowe
                </label>
              </td>
              <td className="space-x-1 px-3 py-2">
                <button
                  disabled={isPending}
                  onClick={() => startTransition(() => fetchNowAction(source.id))}
                  className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
                >
                  Pobierz teraz
                </button>
                <button
                  disabled={isPending}
                  onClick={() =>
                    startTransition(() =>
                      toggleSourceStatusAction(source.id, source.status === "aktywne" ? "wstrzymane" : "aktywne")
                    )
                  }
                  className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
                >
                  {source.status === "aktywne" ? "Wstrzymaj" : "Aktywuj"}
                </button>
                <button
                  disabled={isPending}
                  onClick={() => {
                    if (confirm(`Usunąć źródło „${source.name}”?`)) {
                      startTransition(() => removeSourceAction(source.id));
                    }
                  }}
                  className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                >
                  Usuń
                </button>
              </td>
            </tr>
          ))}
          {sources.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-3 py-6 text-center text-sm text-neutral-400">
                Brak skonfigurowanych źródeł.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
