import { listPublishedArticles } from "@/src/modules/articles/queries";
import { ArticleCard } from "../ArticleCard";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() ?? "";
  const articles = query ? listPublishedArticles({ searchQuery: query, limit: 30 }) : [];

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-neutral-900">Wyszukiwarka</h1>
      <form method="get" className="flex gap-2">
        <input
          name="q"
          defaultValue={query}
          placeholder="Szukaj artykułów..."
          className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
        />
        <button type="submit" className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white">
          Szukaj
        </button>
      </form>

      {query ? (
        <p className="text-sm text-neutral-500">
          Wyniki dla: <strong>{query}</strong> ({articles.length})
        </p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        {articles.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
    </div>
  );
}
