"use client";

import { useState, useTransition } from "react";
import { markFacebookPostPublishedManuallyAction } from "./actions";

interface FacebookPost {
  id: number;
  articleId: number;
  articleTitle: string;
  postText: string;
  status: string;
  isAutomatic: boolean;
  errorMessage: string | null;
  createdAt: string;
}

const STATUS_LABELS: Record<string, string> = {
  do_opublikowania: "Do opublikowania",
  opublikowany_automatycznie: "Opublikowany automatycznie",
  opublikowany_recznie: "Opublikowany ręcznie",
  blad: "Błąd",
};

export function FacebookPostList({ posts }: { posts: FacebookPost[] }) {
  const [isPending, startTransition] = useTransition();
  const [copiedId, setCopiedId] = useState<number | null>(null);

  async function copyToClipboard(id: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Jeśli clipboard API jest niedostępne, tekst jest i tak widoczny do ręcznego skopiowania.
    }
  }

  return (
    <ul className="space-y-2">
      {posts.map((post) => (
        <li key={post.id} className="rounded border border-neutral-200 bg-white p-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-neutral-500">{post.articleTitle}</p>
              <p className="whitespace-pre-wrap text-sm text-neutral-800">{post.postText}</p>
              {post.errorMessage ? <p className="mt-1 text-xs text-red-600">{post.errorMessage}</p> : null}
            </div>
            <span
              className={`shrink-0 rounded px-2 py-0.5 text-xs ${
                post.status === "blad"
                  ? "bg-red-100 text-red-700"
                  : post.status.startsWith("opublikowany")
                    ? "bg-green-100 text-green-700"
                    : "bg-neutral-200 text-neutral-600"
              }`}
            >
              {STATUS_LABELS[post.status]}
            </span>
          </div>
          <div className="mt-2 space-x-1">
            <button
              onClick={() => copyToClipboard(post.id, post.postText)}
              className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
            >
              {copiedId === post.id ? "Skopiowano!" : "Kopiuj"}
            </button>
            {post.status === "do_opublikowania" ? (
              <button
                disabled={isPending}
                onClick={() => startTransition(() => markFacebookPostPublishedManuallyAction(post.id))}
                className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
              >
                Oznacz jako opublikowany ręcznie
              </button>
            ) : null}
          </div>
        </li>
      ))}
      {posts.length === 0 ? (
        <li className="px-3 py-6 text-center text-sm text-neutral-400">Brak przygotowanych postów.</li>
      ) : null}
    </ul>
  );
}
