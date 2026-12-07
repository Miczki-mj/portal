"use client";

import { useActionState } from "react";
import { setAdsenseSettingsAction, type AdsFormState } from "./actions";

export function AdsenseSection({ enabled, publisherId }: { enabled: boolean; publisherId: string }) {
  const [state, formAction, pending] = useActionState<AdsFormState, FormData>(setAdsenseSettingsAction, {});

  return (
    <div className="space-y-2 rounded border border-amber-200 bg-amber-50 p-4">
      <h2 className="text-sm font-semibold text-amber-800">Google AdSense (domyślnie wyłączony)</h2>
      <p className="text-xs text-amber-700">
        Włącz tylko po uzyskaniu konta AdSense i akceptacji serwisu przez Google. Skrypt AdSense nie wczyta się,
        dopóki pole jest wyłączone.
      </p>
      <form action={formAction} className="flex flex-wrap items-end gap-2">
        {state.error ? <p className="w-full text-sm text-red-600">{state.error}</p> : null}
        <label className="flex items-center gap-1 text-sm">
          <input type="checkbox" name="enabled" defaultChecked={enabled} />
          Włącz AdSense
        </label>
        <input
          name="publisherId"
          defaultValue={publisherId}
          placeholder="ca-pub-XXXXXXXXXXXXXXXX"
          className="rounded border border-neutral-300 px-2 py-1.5 text-sm"
        />
        <button disabled={pending} className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
          Zapisz
        </button>
      </form>
    </div>
  );
}
