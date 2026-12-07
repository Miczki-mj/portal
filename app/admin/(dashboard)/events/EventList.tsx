"use client";

import { useTransition } from "react";
import { approveEventAction, rejectEventAction, deleteEventAction } from "./actions";

interface EventItem {
  id: number;
  title: string;
  startsAt: string;
  location: string;
  organizer: string | null;
  status: string;
  sourceId: number | null;
}

const STATUS_LABELS: Record<string, string> = {
  oczekuje: "Oczekuje",
  zatwierdzone: "Zatwierdzone",
  odrzucone: "Odrzucone",
};

export function EventList({ events }: { events: EventItem[] }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="overflow-x-auto rounded border border-neutral-200 bg-white">
      <table className="w-full text-sm">
        <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase text-neutral-500">
          <tr>
            <th className="px-3 py-2">Tytuł</th>
            <th className="px-3 py-2">Data</th>
            <th className="px-3 py-2">Miejsce</th>
            <th className="px-3 py-2">Status</th>
            <th className="px-3 py-2">Akcje</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-100">
          {events.map((event) => (
            <tr key={event.id}>
              <td className="px-3 py-2">
                <div className="font-medium text-neutral-900">{event.title}</div>
                {event.organizer ? <div className="text-xs text-neutral-500">{event.organizer}</div> : null}
              </td>
              <td className="px-3 py-2 text-xs text-neutral-500">{new Date(event.startsAt).toLocaleString("pl-PL")}</td>
              <td className="px-3 py-2 text-xs text-neutral-500">{event.location}</td>
              <td className="px-3 py-2">
                <span
                  className={`rounded px-2 py-0.5 text-xs ${
                    event.status === "zatwierdzone"
                      ? "bg-green-100 text-green-700"
                      : event.status === "odrzucone"
                        ? "bg-red-100 text-red-700"
                        : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {STATUS_LABELS[event.status]}
                </span>
              </td>
              <td className="space-x-1 px-3 py-2">
                {event.status !== "zatwierdzone" ? (
                  <button
                    disabled={isPending}
                    onClick={() => startTransition(() => approveEventAction(event.id))}
                    className="rounded border border-green-300 px-2 py-1 text-xs text-green-700 hover:bg-green-50"
                  >
                    Zatwierdź
                  </button>
                ) : null}
                {event.status !== "odrzucone" ? (
                  <button
                    disabled={isPending}
                    onClick={() => startTransition(() => rejectEventAction(event.id))}
                    className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
                  >
                    Odrzuć
                  </button>
                ) : null}
                <button
                  disabled={isPending}
                  onClick={() => {
                    if (confirm(`Usunąć wydarzenie „${event.title}”?`)) {
                      startTransition(() => deleteEventAction(event.id));
                    }
                  }}
                  className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                >
                  Usuń
                </button>
              </td>
            </tr>
          ))}
          {events.length === 0 ? (
            <tr>
              <td colSpan={5} className="px-3 py-6 text-center text-sm text-neutral-400">
                Brak wydarzeń.
              </td>
            </tr>
          ) : null}
        </tbody>
      </table>
    </div>
  );
}
