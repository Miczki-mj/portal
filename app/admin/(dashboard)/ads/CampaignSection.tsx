"use client";

import { useActionState, useTransition } from "react";
import { createCampaignAction, toggleCampaignActiveAction, deleteCampaignAction, type AdsFormState } from "./actions";

interface Advertiser {
  id: number;
  name: string;
}

interface Category {
  id: number;
  name: string;
}

interface Campaign {
  id: number;
  name: string;
  advertiserName: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  impressionLimit: number | null;
}

export function CampaignSection({
  campaigns,
  advertisers,
  categories,
}: {
  campaigns: Campaign[];
  advertisers: Advertiser[];
  categories: Category[];
}) {
  const [state, formAction, pending] = useActionState<AdsFormState, FormData>(createCampaignAction, {});
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-neutral-700">Kampanie</h2>

      <form action={formAction} className="grid gap-2 rounded border border-neutral-200 bg-white p-3 sm:grid-cols-3">
        {state.error ? <p className="col-span-full text-sm text-red-600">{state.error}</p> : null}
        <select name="advertiserId" required className="rounded border border-neutral-300 px-2 py-1.5 text-sm">
          <option value="">— reklamodawca —</option>
          {advertisers.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <input name="name" placeholder="Nazwa kampanii" required className="rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        <select name="categoryId" className="rounded border border-neutral-300 px-2 py-1.5 text-sm">
          <option value="">Bez dopasowania do kategorii</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <input name="startDate" type="date" required className="rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        <input name="endDate" type="date" required className="rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        <input name="impressionLimit" type="number" placeholder="Limit wyświetleń (opcjonalnie)" className="rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        <button disabled={pending} className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50 sm:col-span-3">
          Dodaj kampanię
        </button>
      </form>

      <div className="overflow-x-auto rounded border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase text-neutral-500">
            <tr>
              <th className="px-3 py-2">Kampania</th>
              <th className="px-3 py-2">Reklamodawca</th>
              <th className="px-3 py-2">Terminy</th>
              <th className="px-3 py-2">Limit</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Akcje</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {campaigns.map((c) => (
              <tr key={c.id}>
                <td className="px-3 py-2">{c.name}</td>
                <td className="px-3 py-2 text-xs text-neutral-500">{c.advertiserName}</td>
                <td className="px-3 py-2 text-xs text-neutral-500">
                  {c.startDate} — {c.endDate}
                </td>
                <td className="px-3 py-2 text-xs text-neutral-500">{c.impressionLimit ?? "—"}</td>
                <td className="px-3 py-2">
                  <span className={`rounded px-2 py-0.5 text-xs ${c.isActive ? "bg-green-100 text-green-700" : "bg-neutral-200 text-neutral-600"}`}>
                    {c.isActive ? "Aktywna" : "Wyłączona"}
                  </span>
                </td>
                <td className="space-x-1 px-3 py-2">
                  <button
                    disabled={isPending}
                    onClick={() => startTransition(() => toggleCampaignActiveAction(c.id, !c.isActive))}
                    className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
                  >
                    {c.isActive ? "Wyłącz" : "Włącz"}
                  </button>
                  <button
                    disabled={isPending}
                    onClick={() => {
                      if (confirm(`Usunąć kampanię „${c.name}”?`)) {
                        startTransition(() => deleteCampaignAction(c.id));
                      }
                    }}
                    className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                  >
                    Usuń
                  </button>
                </td>
              </tr>
            ))}
            {campaigns.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-sm text-neutral-400">
                  Brak kampanii.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
