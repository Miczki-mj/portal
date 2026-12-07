"use client";

import { useActionState } from "react";
import { createCategoryAction, type CategoryFormState } from "./actions";

export function CategoryForm() {
  const [state, formAction, pending] = useActionState<CategoryFormState, FormData>(
    createCategoryAction,
    {}
  );

  return (
    <form action={formAction} className="flex flex-wrap items-end gap-2 rounded border border-neutral-200 bg-white p-3">
      {state.error ? <p className="w-full text-sm text-red-600">{state.error}</p> : null}
      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Nazwa kategorii</label>
        <input name="name" required className="rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>
      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Opis (opcjonalnie)</label>
        <input name="description" className="rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Zapisywanie..." : "Dodaj kategorię"}
      </button>
    </form>
  );
}
