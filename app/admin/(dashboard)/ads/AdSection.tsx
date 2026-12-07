"use client";

import { useActionState, useTransition } from "react";
import { createAdAction, toggleAdActiveAction, deleteAdAction, type AdsFormState } from "./actions";
import { AD_PLACEMENTS } from "@/src/database/schema";

const PLACEMENT_LABELS: Record<string, string> = {
  baner: "Baner",
  boks: "Boks lokalnej firmy",
  miedzy_artykulami: "Między artykułami",
  w_artykule: "W artykule",
};

interface Campaign {
  id: number;
  name: string;
}

interface MediaOption {
  id: number;
  filename: string;
}

interface AdItem {
  id: number;
  placement: string;
  targetUrl: string;
  altText: string;
  isActive: boolean;
  campaignName: string;
  advertiserName: string;
  impressionCount: number;
  clickCount: number;
  ctr: number;
}

export function AdSection({
  ads,
  campaigns,
  mediaOptions,
}: {
  ads: AdItem[];
  campaigns: Campaign[];
  mediaOptions: MediaOption[];
}) {
  const [state, formAction, pending] = useActionState<AdsFormState, FormData>(createAdAction, {});
  const [isPending, startTransition] = useTransition();

  return (
    <div className="space-y-3">
      <h2 className="text-sm font-semibold text-neutral-700">Kreacje reklamowe</h2>

      <form action={formAction} className="grid gap-2 rounded border border-neutral-200 bg-white p-3 sm:grid-cols-3">
        {state.error ? <p className="col-span-full text-sm text-red-600">{state.error}</p> : null}
        <select name="campaignId" required className="rounded border border-neutral-300 px-2 py-1.5 text-sm">
          <option value="">— kampania —</option>
          {campaigns.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="placement" className="rounded border border-neutral-300 px-2 py-1.5 text-sm">
          {AD_PLACEMENTS.map((p) => (
            <option key={p} value={p}>
              {PLACEMENT_LABELS[p]}
            </option>
          ))}
        </select>
        <select name="mediaId" className="rounded border border-neutral-300 px-2 py-1.5 text-sm">
          <option value="">Bez obrazu (biblioteka zdjęć)</option>
          {mediaOptions.map((m) => (
            <option key={m.id} value={m.id}>
              {m.filename}
            </option>
          ))}
        </select>
        <input name="targetUrl" placeholder="https://..." required className="rounded border border-neutral-300 px-2 py-1.5 text-sm sm:col-span-2" />
        <input name="altText" placeholder="Opis alternatywny" required className="rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        <button disabled={pending} className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50 sm:col-span-3">
          Dodaj kreację
        </button>
      </form>

      <div className="overflow-x-auto rounded border border-neutral-200 bg-white">
        <table className="w-full text-sm">
          <thead className="border-b border-neutral-200 bg-neutral-50 text-left text-xs uppercase text-neutral-500">
            <tr>
              <th className="px-3 py-2">Kampania / miejsce</th>
              <th className="px-3 py-2">Wyświetlenia</th>
              <th className="px-3 py-2">Kliknięcia</th>
              <th className="px-3 py-2">CTR</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2">Akcje</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100">
            {ads.map((ad) => (
              <tr key={ad.id}>
                <td className="px-3 py-2">
                  <div className="font-medium text-neutral-900">
                    {ad.campaignName} ({ad.advertiserName})
                  </div>
                  <div className="text-xs text-neutral-500">{PLACEMENT_LABELS[ad.placement]} — {ad.altText}</div>
                </td>
                <td className="px-3 py-2 text-xs text-neutral-500">{ad.impressionCount}</td>
                <td className="px-3 py-2 text-xs text-neutral-500">{ad.clickCount}</td>
                <td className="px-3 py-2 text-xs text-neutral-500">{(ad.ctr * 100).toFixed(1)}%</td>
                <td className="px-3 py-2">
                  <span className={`rounded px-2 py-0.5 text-xs ${ad.isActive ? "bg-green-100 text-green-700" : "bg-neutral-200 text-neutral-600"}`}>
                    {ad.isActive ? "Aktywna" : "Wyłączona"}
                  </span>
                </td>
                <td className="space-x-1 px-3 py-2">
                  <button
                    disabled={isPending}
                    onClick={() => startTransition(() => toggleAdActiveAction(ad.id, !ad.isActive))}
                    className="rounded border border-neutral-300 px-2 py-1 text-xs hover:bg-neutral-100"
                  >
                    {ad.isActive ? "Wyłącz" : "Włącz"}
                  </button>
                  <button
                    disabled={isPending}
                    onClick={() => {
                      if (confirm("Usunąć tę kreację reklamową?")) {
                        startTransition(() => deleteAdAction(ad.id));
                      }
                    }}
                    className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                  >
                    Usuń
                  </button>
                </td>
              </tr>
            ))}
            {ads.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-3 py-6 text-center text-sm text-neutral-400">
                  Brak kreacji reklamowych.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </div>
  );
}
