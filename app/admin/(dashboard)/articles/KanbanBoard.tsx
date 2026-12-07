"use client";

import Link from "next/link";
import { useTransition } from "react";
import { changeArticleStatusAction } from "./actions";
import { ARTICLE_STATUSES } from "@/src/database/schema";

const STATUS_LABELS: Record<string, string> = {
  nowe: "Nowe",
  w_opracowaniu: "W opracowaniu",
  do_sprawdzenia: "Do sprawdzenia",
  do_poprawy: "Do poprawy",
  oczekuje_na_administratora: "Oczekuje na administratora",
  zaplanowane: "Zaplanowane",
  opublikowane: "Opublikowane",
  odrzucone: "Odrzucone",
};

interface KanbanArticle {
  id: number;
  title: string;
  status: string;
  updatedAt: string;
  categoryName: string | null;
  isTestData: boolean;
}

export function KanbanBoard({ articles }: { articles: KanbanArticle[] }) {
  const [isPending, startTransition] = useTransition();

  return (
    <div className="flex gap-4 overflow-x-auto pb-4">
      {ARTICLE_STATUSES.map((status) => {
        const items = articles.filter((a) => a.status === status);
        return (
          <div key={status} className="w-64 flex-shrink-0 rounded border border-neutral-200 bg-white">
            <div className="border-b border-neutral-200 bg-neutral-50 px-3 py-2">
              <p className="text-xs font-semibold uppercase text-neutral-600">
                {STATUS_LABELS[status]} ({items.length})
              </p>
            </div>
            <div className="space-y-2 p-2">
              {items.map((article) => (
                <div key={article.id} className="rounded border border-neutral-200 p-2 text-sm">
                  <Link href={`/admin/articles/${article.id}`} className="font-medium text-neutral-900 hover:underline">
                    {article.title}
                  </Link>
                  {article.isTestData ? (
                    <span className="ml-1 rounded bg-amber-100 px-1 text-[10px] text-amber-700">TESTOWE</span>
                  ) : null}
                  <p className="mt-1 text-xs text-neutral-500">{article.categoryName ?? "bez kategorii"}</p>
                  <select
                    value={article.status}
                    disabled={isPending}
                    onChange={(e) =>
                      startTransition(() => {
                        changeArticleStatusAction(article.id, e.target.value);
                      })
                    }
                    className="mt-2 w-full rounded border border-neutral-300 px-1 py-1 text-xs"
                  >
                    {ARTICLE_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABELS[s]}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
              {items.length === 0 ? <p className="p-2 text-xs text-neutral-400">brak</p> : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
