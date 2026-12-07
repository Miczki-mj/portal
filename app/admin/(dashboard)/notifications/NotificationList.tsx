"use client";

import Link from "next/link";
import { useTransition } from "react";
import { markNotificationAsReadAction, markAllNotificationsAsReadAction } from "./actions";

interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  link: string | null;
  isRead: boolean;
  createdAt: string;
}

const TYPE_LABELS: Record<string, string> = {
  nowy_artykul: "Nowy artykuł",
  do_zatwierdzenia: "Do zatwierdzenia",
  blad_agenta: "Błąd agenta",
  problem_zrodla: "Problem ze źródłem",
  limit_wykorzystania: "Limit wykorzystania",
  problem_systemowy: "Problem systemowy",
};

export function NotificationList({ notifications }: { notifications: Notification[] }) {
  const [isPending, startTransition] = useTransition();
  const hasUnread = notifications.some((n) => !n.isRead);

  return (
    <div className="space-y-3">
      {hasUnread ? (
        <button
          disabled={isPending}
          onClick={() => startTransition(() => markAllNotificationsAsReadAction())}
          className="rounded border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100"
        >
          Oznacz wszystkie jako przeczytane
        </button>
      ) : null}

      <ul className="divide-y divide-neutral-100 rounded border border-neutral-200 bg-white">
        {notifications.map((n) => (
          <li key={n.id} className={`flex items-start justify-between gap-3 px-3 py-2 text-sm ${n.isRead ? "" : "bg-amber-50"}`}>
            <div>
              <p className="text-xs font-medium uppercase text-neutral-500">{TYPE_LABELS[n.type] ?? n.type}</p>
              <p className="font-medium text-neutral-900">{n.title}</p>
              <p className="text-neutral-600">{n.message}</p>
              <p className="text-xs text-neutral-400">{new Date(n.createdAt).toLocaleString("pl-PL")}</p>
              {n.link ? (
                <Link href={n.link} className="text-xs underline">
                  Przejdź
                </Link>
              ) : null}
            </div>
            {!n.isRead ? (
              <button
                disabled={isPending}
                onClick={() => startTransition(() => markNotificationAsReadAction(n.id))}
                className="shrink-0 rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
              >
                Oznacz jako przeczytane
              </button>
            ) : null}
          </li>
        ))}
        {notifications.length === 0 ? (
          <li className="px-3 py-6 text-center text-sm text-neutral-400">Brak powiadomień.</li>
        ) : null}
      </ul>
    </div>
  );
}
