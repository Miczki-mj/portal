"use client";

import { useActionState } from "react";
import { saveFacebookSettingsAction, type FacebookSettingsFormState } from "./actions";

interface Category {
  id: number;
  name: string;
}

export function FacebookSettingsForm({
  enabled,
  pageId,
  hasAccessToken,
  autoPublishCategoryIds,
  categories,
}: {
  enabled: boolean;
  pageId: string | null;
  hasAccessToken: boolean;
  autoPublishCategoryIds: number[];
  categories: Category[];
}) {
  const [state, formAction, pending] = useActionState<FacebookSettingsFormState, FormData>(
    saveFacebookSettingsAction,
    {}
  );

  return (
    <form action={formAction} className="space-y-3 rounded border border-amber-200 bg-amber-50 p-4">
      <h2 className="text-sm font-semibold text-amber-800">Moduł Meta / Facebook (domyślnie wyłączony)</h2>
      <p className="text-xs text-amber-700">
        Automatyczna publikacja działa wyłącznie przez oficjalne Graph API i tylko dla wybranych kategorii. Bez
        włączenia tego modułu system zawsze przygotowuje gotowe posty do ręcznego skopiowania.
      </p>

      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="enabled" defaultChecked={enabled} />
        Włącz automatyczną publikację
      </label>

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Page ID</label>
          <input name="pageId" defaultValue={pageId ?? ""} className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">
            Token dostępu strony {hasAccessToken ? "(ustawiony — pole poniżej go zastąpi)" : ""}
          </label>
          <input name="accessToken" type="password" autoComplete="off" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
      </div>

      <div className="space-y-1">
        <p className="text-xs font-medium text-neutral-700">Kategorie z dozwoloną automatyczną publikacją</p>
        <div className="flex flex-wrap gap-3">
          {categories.map((c) => (
            <label key={c.id} className="flex items-center gap-1 text-sm">
              <input type="checkbox" name="categoryIds" value={c.id} defaultChecked={autoPublishCategoryIds.includes(c.id)} />
              {c.name}
            </label>
          ))}
        </div>
      </div>

      <button disabled={pending} className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
        Zapisz ustawienia
      </button>
    </form>
  );
}
