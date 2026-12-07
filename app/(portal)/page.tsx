import { listPublishedArticles } from "@/src/modules/articles/queries";
import { ArticleCard } from "./ArticleCard";
import { WeatherWidget } from "./WeatherWidget";
import { AdSlot } from "./AdSlot";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const articles = listPublishedArticles({ limit: 20 });
  const [featured, ...rest] = articles;

  if (!featured) {
    return (
      <div className="space-y-8">
        <WeatherWidget />
        <p className="py-20 text-center text-neutral-500">
          Brak opublikowanych artykułów. Wróć tutaj, gdy administrator opublikuje pierwszy materiał.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <AdSlot placement="baner" />
      <WeatherWidget />
      <ArticleCard article={featured} />
      <AdSlot placement="boks" />
      <div className="grid gap-4 sm:grid-cols-2">
        {rest.map((article) => (
          <ArticleCard key={article.id} article={article} />
        ))}
      </div>
    </div>
  );
}
