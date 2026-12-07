import Link from "next/link";
import { listArticlesForKanban } from "@/src/modules/articles/queries";
import { KanbanBoard } from "./KanbanBoard";

export default async function ArticlesQueuePage() {
  const articles = listArticlesForKanban();

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-neutral-900">Kolejka redakcyjna</h1>
        <Link
          href="/admin/articles/new"
          className="rounded bg-neutral-900 px-3 py-2 text-sm font-medium text-white hover:bg-neutral-800"
        >
          + Nowy artykuł
        </Link>
      </div>
      <KanbanBoard articles={articles} />
    </div>
  );
}
