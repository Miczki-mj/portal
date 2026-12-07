import { listCategories } from "@/src/modules/articles/queries";
import { CategoryForm } from "./CategoryForm";

export default async function CategoriesPage() {
  const categories = listCategories();

  return (
    <div className="max-w-2xl space-y-4">
      <h1 className="text-xl font-semibold text-neutral-900">Kategorie</h1>
      <CategoryForm />
      <ul className="divide-y divide-neutral-100 rounded border border-neutral-200 bg-white">
        {categories.map((c) => (
          <li key={c.id} className="px-3 py-2 text-sm">
            <span className="font-medium text-neutral-900">{c.name}</span>
            <span className="ml-2 text-xs text-neutral-500">/{c.slug}</span>
            {c.description ? <p className="text-xs text-neutral-500">{c.description}</p> : null}
          </li>
        ))}
        {categories.length === 0 ? (
          <li className="px-3 py-4 text-sm text-neutral-400">Brak kategorii.</li>
        ) : null}
      </ul>
    </div>
  );
}
