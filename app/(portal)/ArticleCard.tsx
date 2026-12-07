import Link from "next/link";

export interface ArticleCardData {
  title: string;
  lead: string;
  slug: string;
  publishedAt: string | null;
  categoryName?: string | null;
  isTestData?: boolean;
}

export function ArticleCard({ article }: { article: ArticleCardData }) {
  return (
    <article className="rounded border border-neutral-200 p-4 transition hover:border-neutral-300 hover:shadow-sm">
      {article.isTestData ? (
        <span className="mb-1 inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
          MATERIAŁ TESTOWY
        </span>
      ) : null}
      {article.categoryName ? (
        <p className="text-xs font-medium uppercase text-neutral-500">{article.categoryName}</p>
      ) : null}
      <h3 className="mt-1 text-lg font-semibold text-neutral-900">
        <Link href={`/artykul/${article.slug}`} className="hover:underline">
          {article.title}
        </Link>
      </h3>
      <p className="mt-1 text-sm text-neutral-600">{article.lead}</p>
      {article.publishedAt ? (
        <p className="mt-2 text-xs text-neutral-400">{new Date(article.publishedAt).toLocaleString("pl-PL")}</p>
      ) : null}
    </article>
  );
}
