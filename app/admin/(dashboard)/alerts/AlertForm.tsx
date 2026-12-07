"use client";

import { useActionState } from "react";
import { createAlertAction, type AlertFormState } from "./actions";

export function AlertForm() {
  const [state, formAction, pending] = useActionState<AlertFormState, FormData>(createAlertAction, {});

  return (
    <form action={formAction} className="space-y-3 rounded border border-neutral-200 bg-white p-4">
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}

      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Tytuł</label>
        <input name="title" required className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Treść</label>
        <textarea name="content" required rows={3} className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Poziom</label>
          <select name="level" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm">
            <option value="informacja">Informacja</option>
            <option value="ostrzezenie">Ostrzeżenie</option>
            <option value="alarm">Alarm</option>
          </select>
        </div>
        <div className="space-y-1 sm:col-span-2">
          <label className="block text-xs font-medium text-neutral-700">Jawne źródło informacji</label>
          <input name="source" required placeholder="np. Wojewódzki Inspektorat Ochrony Środowiska" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Data wygaśnięcia</label>
        <input name="expiresAt" type="datetime-local" required className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Publikowanie..." : "Opublikuj alert"}
      </button>
    </form>
  );
}
