import { listCategories } from "@/src/modules/articles/queries";
import { ArticleForm } from "../ArticleForm";
import { createArticleAction } from "../actions";

export default async function NewArticlePage() {
  const categories = listCategories();

  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-xl font-semibold text-neutral-900">Nowy artykuł</h1>
      <ArticleForm
        action={createArticleAction}
        categories={categories}
        submitLabel="Utwórz artykuł"
        initial={{
          title: "",
          lead: "",
          content: "",
          slug: "",
          seoTitle: "",
          metaDescription: "",
          keywords: "",
          categoryId: null,
          status: "nowe",
          authorLabel: "Redakcja Projekt BB",
          eventDate: "",
          tagNames: "",
        }}
      />
    </div>
  );
}
