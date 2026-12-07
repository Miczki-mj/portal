"use client";

import { useActionState } from "react";
import { createProviderAction, type ProviderFormState } from "./actions";

export function ProviderForm() {
  const [state, formAction, pending] = useActionState<ProviderFormState, FormData>(createProviderAction, {});

  return (
    <form action={formAction} className="space-y-3 rounded border border-neutral-200 bg-white p-4">
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Nazwa dostawcy</label>
          <input name="name" required placeholder="np. Gemini" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Typ</label>
          <input name="type" required placeholder="np. gemini" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
      </div>
      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Klucz API (opcjonalnie — zostanie zaszyfrowany DPAPI)</label>
        <input name="apiKey" type="password" autoComplete="off" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Priorytet (niższy = ważniejszy)</label>
          <input name="priority" type="number" defaultValue={100} className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Dzienny limit zapytań (opcjonalnie)</label>
          <input name="dailyLimit" type="number" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm text-neutral-700">
        <input name="isPaid" type="checkbox" />
        Dostawca płatny — nie zostanie użyty automatycznie bez wyraźnej zgody administratora.
      </label>
      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Zapisywanie..." : "Dodaj dostawcę"}
      </button>
    </form>
  );
}
