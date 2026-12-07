"use client";

import { useActionState, useTransition } from "react";
import { createAdvertiserAction, deleteAdvertiserAction, type AdsFormState } from "./actions";

interface Advertiser {
  id: number;
  name: string;
  contactEmail: string | null;
  contactPhone: string | null;
}

export function AdvertiserSection({ advertisers }: { advertisers: Advertiser[] }) {
  const [state, formAction, pending] = useActionState<AdsFormState, FormData>(createAdvertiserAction, {});
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-neutral-700">Reklamodawcy</h2>

      <form action={formAction} className="flex flex-wrap items-end gap-2 rounded border border-neutral-200 bg-white p-3">
        {state.error ? <p className="w-full text-sm text-red-600">{state.error}</p> : null}
        <input name="name" placeholder="Nazwa firmy" required className="rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        <input name="contactEmail" placeholder="E-mail" type="email" className="rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        <input name="contactPhone" placeholder="Telefon" className="rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        <button disabled={pending} className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
          Dodaj
        </button>
      </form>

      <ul className="divide-y divide-neutral-100 rounded border border-neutral-200 bg-white">
        {advertisers.map((a) => (
          <li key={a.id} className="flex items-center justify-between px-3 py-2 text-sm">
            <span>
              {a.name}
              {a.contactEmail ? <span className="ml-2 text-xs text-neutral-500">{a.contactEmail}</span> : null}
            </span>
            <button
              disabled={isPending}
              onClick={() => {
                if (confirm(`Usunąć reklamodawcę „${a.name}” (wraz z kampaniami)?`)) {
                  startTransition(() => deleteAdvertiserAction(a.id));
                }
              }}
              className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
            >
              Usuń
            </button>
          </li>
        ))}
        {advertisers.length === 0 ? (
          <li className="px-3 py-6 text-center text-sm text-neutral-400">Brak reklamodawców.</li>
        ) : null}
      </ul>
    </div>
  );
}
