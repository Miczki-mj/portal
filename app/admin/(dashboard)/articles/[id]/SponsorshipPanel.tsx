"use client";

import { useState, useTransition } from "react";
import { setSponsorshipAction, clearSponsorshipAction } from "../actions";

interface Advertiser {
  id: number;
  name: string;
}

interface Campaign {
  id: number;
  advertiserId: number;
  name: string;
}

interface SponsorshipPanelProps {
  articleId: number;
  isSponsored: boolean;
  sponsorAdvertiserId: number | null;
  sponsorCampaignId: number | null;
  advertisers: Advertiser[];
  campaigns: Campaign[];
}

export function SponsorshipPanel({
  articleId,
  isSponsored,
  sponsorAdvertiserId,
  sponsorCampaignId,
  advertisers,
  campaigns,
}: SponsorshipPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [advertiserId, setAdvertiserId] = useState(sponsorAdvertiserId ?? advertisers[0]?.id ?? 0);
  const [campaignId, setCampaignId] = useState(sponsorCampaignId ?? 0);

  const availableCampaigns = campaigns.filter((c) => c.advertiserId === advertiserId);

  return (
    <div className="space-y-3 border-t border-neutral-200 pt-6">
      <h2 className="text-sm font-semibold text-neutral-700">Artykuł sponsorowany</h2>

      {isSponsored ? (
        <div className="flex items-center justify-between rounded border border-neutral-200 bg-white p-3 text-sm">
          <span>
            Oznaczony jako sponsorowany ({advertisers.find((a) => a.id === sponsorAdvertiserId)?.name ?? "nieznany reklamodawca"})
          </span>
          <button
            disabled={isPending}
            onClick={() => startTransition(() => clearSponsorshipAction(articleId))}
            className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
          >
            Usuń oznaczenie
          </button>
        </div>
      ) : advertisers.length === 0 ? (
        <p className="text-sm text-neutral-500">
          Brak reklamodawców w bazie — dodaj reklamodawcę w module Reklamy, aby oznaczyć ten artykuł jako sponsorowany.
        </p>
      ) : (
        <div className="flex flex-wrap items-end gap-2">
          <div className="space-y-1">
            <label className="block text-xs font-medium text-neutral-700">Reklamodawca</label>
            <select
              value={advertiserId}
              onChange={(e) => setAdvertiserId(Number(e.target.value))}
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
            >
              {advertisers.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-medium text-neutral-700">Kampania (opcjonalnie)</label>
            <select
              value={campaignId}
              onChange={(e) => setCampaignId(Number(e.target.value))}
              className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
            >
              <option value={0}>— brak —</option>
              {availableCampaigns.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <button
            disabled={isPending}
            onClick={() =>
              startTransition(() => setSponsorshipAction(articleId, advertiserId, campaignId || null))
            }
            className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
          >
            Oznacz jako sponsorowany
          </button>
        </div>
      )}
    </div>
  );
}
