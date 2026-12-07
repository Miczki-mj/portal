"use client";

import { useActionState } from "react";
import { submitClassifiedAction, type ClassifiedSubmitFormState } from "./actions";
import { CLASSIFIED_CATEGORIES } from "@/src/database/schema";

const CATEGORY_LABELS: Record<string, string> = {
  praca: "Praca",
  nieruchomosci: "Nieruchomości",
  uslugi: "Usługi",
  motoryzacja: "Motoryzacja",
  kupie: "Kupię",
  sprzedam: "Sprzedam",
  oddam_za_darmo: "Oddam za darmo",
};

export function ClassifiedSubmitForm() {
  const [state, formAction, pending] = useActionState<ClassifiedSubmitFormState, FormData>(
    submitClassifiedAction,
    {}
  );

  if (state.success) {
    return (
      <p className="rounded border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-700">
        Dziękujemy! Ogłoszenie zostało przesłane i czeka na akceptację administratora.
      </p>
    );
  }

  return (
    <form action={formAction} className="relative space-y-3 rounded border border-neutral-200 p-4">
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}

      {/* Honeypot — pole niewidoczne dla ludzi, wykrywa boty wypełniające wszystkie pola. */}
      <div className="absolute left-[-9999px]" aria-hidden="true">
        <label htmlFor="website">Strona WWW</label>
        <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-medium text-neutral-700">Tytuł</label>
        <input name="title" required className="w-full rounded border border-neutral-300 px-3 py-2 text-sm" />
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-medium text-neutral-700">Kategoria</label>
        <select name="category" className="w-full rounded border border-neutral-300 px-3 py-2 text-sm">
          {CLASSIFIED_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {CATEGORY_LABELS[c]}
            </option>
          ))}
        </select>
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-medium text-neutral-700">Treść</label>
        <textarea name="content" required rows={4} className="w-full rounded border border-neutral-300 px-3 py-2 text-sm" />
      </div>

      <div className="space-y-1">
        <label className="block text-sm font-medium text-neutral-700">Dane kontaktowe</label>
        <input name="contactInfo" required className="w-full rounded border border-neutral-300 px-3 py-2 text-sm" />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Wysyłanie..." : "Wyślij do moderacji"}
      </button>
    </form>
  );
}
