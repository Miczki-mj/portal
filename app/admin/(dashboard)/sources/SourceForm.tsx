"use client";

import { useActionState } from "react";
import { createSourceAction, type SourceFormState } from "./actions";

export function SourceForm() {
  const [state, formAction, pending] = useActionState<SourceFormState, FormData>(
    createSourceAction,
    {}
  );

  return (
    <form action={formAction} className="space-y-3 rounded border border-neutral-200 bg-white p-4">
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Nazwa źródła</label>
          <input name="name" required className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Typ</label>
          <select name="type" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm">
            <option value="rss">RSS</option>
            <option value="strona_www">Strona WWW</option>
          </select>
        </div>
      </div>
      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Adres URL</label>
        <input
          name="url"
          type="url"
          required
          placeholder="https://..."
          className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm"
        />
      </div>
      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Opis (opcjonalnie)</label>
        <input name="description" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Zapisywanie..." : "Dodaj źródło"}
      </button>
    </form>
  );
}
