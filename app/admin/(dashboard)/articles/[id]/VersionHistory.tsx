"use client";

import { useState, useTransition } from "react";
import { restoreVersionAction } from "../actions";

interface Version {
  id: number;
  title: string;
  status: string;
  editorNote: string | null;
  createdAt: string;
}

export function VersionHistory({ articleId, versions }: { articleId: number; versions: Version[] }) {
  const [isPending, startTransition] = useTransition();
  const [confirmId, setConfirmId] = useState<number | null>(null);

  if (versions.length === 0) return null;

  return (
    <div className="space-y-2 border-t border-neutral-200 pt-6">
      <h2 className="text-sm font-semibold text-neutral-700">Historia wersji ({versions.length})</h2>
      <ul className="divide-y divide-neutral-100 rounded border border-neutral-200">
        {versions.map((v) => (
          <li key={v.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <div>
              <p className="text-neutral-800">{v.title}</p>
              <p className="text-xs text-neutral-500">
                {v.createdAt} — status: {v.status}
                {v.editorNote ? ` — ${v.editorNote}` : ""}
              </p>
            </div>
            {confirmId === v.id ? (
              <div className="flex gap-1">
                <button
                  disabled={isPending}
                  onClick={() =>
                    startTransition(async () => {
                      await restoreVersionAction(articleId, v.id);
                      setConfirmId(null);
                    })
                  }
                  className="rounded bg-neutral-900 px-2 py-1 text-xs text-white"
                >
                  Potwierdź
                </button>
                <button onClick={() => setConfirmId(null)} className="rounded border px-2 py-1 text-xs">
                  Anuluj
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmId(v.id)}
                className="rounded border border-neutral-300 px-2 py-1 text-xs text-neutral-700 hover:bg-neutral-100"
              >
                Przywróć
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
