"use client";

import { useActionState, useState } from "react";
import { RichTextEditor } from "./RichTextEditor";
import type { ArticleFormState } from "./actions";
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

export interface ArticleFormValues {
  id?: number;
  title: string;
  lead: string;
  content: string;
  slug: string;
  seoTitle: string;
  metaDescription: string;
  keywords: string;
  categoryId: number | null;
  status: string;
  authorLabel: string;
  eventDate: string;
  tagNames: string;
}

interface Category {
  id: number;
  name: string;
}

interface ArticleFormProps {
  action: (prevState: ArticleFormState, formData: FormData) => Promise<ArticleFormState>;
  categories: Category[];
  initial: ArticleFormValues;
  submitLabel: string;
}

export function ArticleForm({ action, categories, initial, submitLabel }: ArticleFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const [slugTouched, setSlugTouched] = useState(Boolean(initial.slug));
  const [slug, setSlug] = useState(initial.slug);
  const [title, setTitle] = useState(initial.title);

  function slugify(input: string): string {
    return input
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
  }

  function handleTitleChange(value: string) {
    setTitle(value);
    if (!slugTouched) setSlug(slugify(value));
  }

  const err = (field: string) => state.fieldErrors?.[field];

  return (
    <form action={formAction} className="space-y-5">
      {state.error ? (
        <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1 sm:col-span-2">
          <label className="block text-sm font-medium text-neutral-700">Tytuł</label>
          <input
            name="title"
            value={title}
            onChange={(e) => handleTitleChange(e.target.value)}
            required
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
          />
          {err("title") ? <p className="text-xs text-red-600">{err("title")}</p> : null}
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium text-neutral-700">Status</label>
          <select
            name="status"
            defaultValue={initial.status}
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
          >
            {ARTICLE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-medium text-neutral-700">Przyjazny adres URL (slug)</label>
        <input
          name="slug"
          value={slug}
          onChange={(e) => {
            setSlugTouched(true);
            setSlug(e.target.value);
          }}
          required
          className="w-full rounded border border-neutral-300 px-3 py-2 text-sm font-mono"
        />
        {err("slug") ? <p className="text-xs text-red-600">{err("slug")}</p> : null}
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-medium text-neutral-700">Lead</label>
        <textarea
          name="lead"
          defaultValue={initial.lead}
          required
          rows={3}
          className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
        />
        {err("lead") ? <p className="text-xs text-red-600">{err("lead")}</p> : null}
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-medium text-neutral-700">Treść</label>
        <RichTextEditor name="content" initialContent={initial.content} />
        {err("content") ? <p className="text-xs text-red-600">{err("content")}</p> : null}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-sm font-medium text-neutral-700">Kategoria</label>
          <select
            name="categoryId"
            defaultValue={initial.categoryId ?? ""}
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
          >
            <option value="">— brak —</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label className="block text-sm font-medium text-neutral-700">Autorstwo</label>
          <select
            name="authorLabel"
            defaultValue={initial.authorLabel}
            className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
          >
            <option value="Redakcja Projekt BB">Redakcja Projekt BB</option>
            <option value="Opracowanie wlasne">Opracowanie własne</option>
            <option value="Informacja prasowa">Informacja prasowa</option>
            <option value="Material partnerski">Materiał partnerski</option>
          </select>
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-medium text-neutral-700">Tagi (oddzielone przecinkami)</label>
        <input
          name="tagNames"
          defaultValue={initial.tagNames}
          className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
        />
      </div>

      <details className="rounded border border-neutral-200 p-3">
        <summary className="cursor-pointer text-sm font-medium text-neutral-700">SEO i dodatkowe</summary>
        <div className="mt-3 space-y-3">
          <div className="space-y-1">
            <label className="block text-sm font-medium text-neutral-700">Tytuł SEO</label>
            <input
              name="seoTitle"
              defaultValue={initial.seoTitle}
              maxLength={70}
              className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-neutral-700">Meta description</label>
            <textarea
              name="metaDescription"
              defaultValue={initial.metaDescription}
              maxLength={160}
              rows={2}
              className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-neutral-700">Słowa kluczowe</label>
            <input
              name="keywords"
              defaultValue={initial.keywords}
              className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-neutral-700">Data zdarzenia</label>
            <input
              name="eventDate"
              type="date"
              defaultValue={initial.eventDate}
              className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-sm font-medium text-neutral-700">
              Notatka redakcyjna do tej wersji
            </label>
            <input
              name="editorNote"
              placeholder="np. poprawiono datę zdarzenia"
              className="w-full rounded border border-neutral-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
      </details>

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-800 disabled:opacity-50"
      >
        {pending ? "Zapisywanie..." : submitLabel}
      </button>
    </form>
  );
}
