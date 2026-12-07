import { notFound } from "next/navigation";
import { getCategoryBySlug, listPublishedArticles } from "@/src/modules/articles/queries";
import { ArticleCard } from "../../ArticleCard";

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const category = getCategoryBySlug(slug);
  if (!category) notFound();

  const articles = listPublishedArticles({ categoryId: category.id, limit: 30 });

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-neutral-900">{category.name}</h1>
      {category.description ? <p className="text-neutral-600">{category.description}</p> : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {articles.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
        {articles.length === 0 ? (
          <p className="text-neutral-500">Brak opublikowanych artykułów w tej kategorii.</p>
        ) : null}
      </div>
    </div>
  );
}
