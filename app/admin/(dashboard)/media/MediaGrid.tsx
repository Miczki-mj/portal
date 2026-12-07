"use client";

import Link from "next/link";
import { useTransition } from "react";
import { deleteMediaAction } from "./actions";

interface MediaItem {
  id: number;
  filename: string;
  altText: string;
  caption: string | null;
  thumbnailUrl: string;
  source: string;
  author: string;
}

export function MediaGrid({ items }: { items: MediaItem[] }) {
  const [isPending, startTransition] = useTransition();

  if (items.length === 0) {
    return <p className="text-sm text-neutral-400">Biblioteka jest pusta. Dodaj pierwsze zdjęcie powyżej.</p>;
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
      {items.map((item) => (
        <div key={item.id} className="overflow-hidden rounded border border-neutral-200 bg-white">
          <Link href={`/admin/media/${item.id}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.thumbnailUrl} alt={item.altText} className="h-28 w-full object-cover" />
          </Link>
          <div className="space-y-1 p-2">
            <p className="truncate text-xs font-medium text-neutral-800">{item.caption ?? item.filename}</p>
            <p className="truncate text-xs text-neutral-500">
              {item.source} — {item.author}
            </p>
            <button
              disabled={isPending}
              onClick={() => {
                if (confirm(`Usunąć zdjęcie „${item.filename}”?`)) {
                  startTransition(() => deleteMediaAction(item.id));
                }
              }}
              className="w-full rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
            >
              Usuń
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
