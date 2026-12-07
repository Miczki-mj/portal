"use client";

import { useState, useTransition } from "react";
import { approveClassifiedAction, rejectClassifiedAction, deleteClassifiedAction } from "./actions";

interface ClassifiedItem {
  id: number;
  title: string;
  content: string;
  category: string;
  contactInfo: string;
  status: string;
  rejectionReason: string | null;
  createdAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  oczekuje: "Oczekuje",
  zatwierdzone: "Zatwierdzone",
  odrzucone: "Odrzucone",
};

export function ClassifiedModerationList({ items }: { items: ClassifiedItem[] }) {
  const [isPending, startTransition] = useTransition();
  const [rejectingId, setRejectingId] = useState<number | null>(null);
  const [reason, setReason] = useState("");

  return (
    <div className="space-y-3">
      {items.map((item) => (
        <div key={item.id} className="rounded border border-neutral-200 bg-white p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-medium text-neutral-900">{item.title}</p>
              <p className="text-xs text-neutral-500">
                {item.category} — {item.contactInfo} — {new Date(item.createdAt).toLocaleString("pl-PL")}
              </p>
              <p className="mt-1 text-sm text-neutral-700">{item.content}</p>
              {item.rejectionReason ? (
                <p className="mt-1 text-xs text-red-600">Powód odrzucenia: {item.rejectionReason}</p>
              ) : null}
            </div>
            <span
              className={`shrink-0 rounded px-2 py-0.5 text-xs ${
                item.status === "zatwierdzone"
                  ? "bg-green-100 text-green-700"
                  : item.status === "odrzucone"
                    ? "bg-red-100 text-red-700"
                    : "bg-amber-100 text-amber-700"
              }`}
            >
              {STATUS_LABELS[item.status]}
            </span>
          </div>

          <div className="mt-2 space-x-1">
            {item.status !== "zatwierdzone" ? (
              <button
                disabled={isPending}
                onClick={() => startTransition(() => approveClassifiedAction(item.id))}
                className="rounded border border-green-300 px-2 py-1 text-xs text-green-700 hover:bg-green-50"
              >
                Zatwierdź
              </button>
            ) : null}
            {rejectingId === item.id ? (
              <span className="inline-flex items-center gap-1">
                <input
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Powód odrzucenia"
                  className="rounded border border-neutral-300 px-2 py-1 text-xs"
                />
                <button
                  disabled={isPending || !reason.trim()}
                  onClick={() =>
                    startTransition(() => {
                      void rejectClassifiedAction(item.id, reason);
                      setRejectingId(null);
                      setReason("");
                    })
                  }
                  className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
                >
                  Potwierdź
                </button>
              </span>
            ) : item.status !== "odrzucone" ? (
              <button
                disabled={isPending}
                onClick={() => setRejectingId(item.id)}
                className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
              >
                Odrzuć
              </button>
            ) : null}
            <button
              disabled={isPending}
              onClick={() => {
                if (confirm(`Usunąć ogłoszenie „${item.title}”?`)) {
                  startTransition(() => deleteClassifiedAction(item.id));
                }
              }}
              className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
            >
              Usuń
            </button>
          </div>
        </div>
      ))}
      {items.length === 0 ? <p className="text-sm text-neutral-400">Brak ogłoszeń.</p> : null}
    </div>
  );
}
