"use client";

import { useActionState } from "react";
import { createEventAction, type EventFormState } from "./actions";

export function EventForm() {
  const [state, formAction, pending] = useActionState<EventFormState, FormData>(createEventAction, {});

  return (
    <form action={formAction} className="space-y-3 rounded border border-neutral-200 bg-white p-4">
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}

      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Tytuł</label>
        <input name="title" required className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Opis</label>
        <textarea name="description" required rows={2} className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Data i godzina startu</label>
          <input name="startsAt" type="datetime-local" required className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Data i godzina zakończenia (opcjonalnie)</label>
          <input name="endsAt" type="datetime-local" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Miejsce</label>
          <input name="location" required className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Organizator (opcjonalnie)</label>
          <input name="organizer" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Link do źródła (opcjonalnie)</label>
        <input name="sourceUrl" placeholder="https://..." className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Zapisywanie..." : "Dodaj wydarzenie (do akceptacji)"}
      </button>
    </form>
  );
}
