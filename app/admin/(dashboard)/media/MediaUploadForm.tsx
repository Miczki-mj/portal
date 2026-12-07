"use client";

import { useActionState } from "react";
import { uploadMediaAction, type MediaUploadFormState } from "./actions";
import { MEDIA_LICENSE_BASES } from "@/src/database/schema";

const LICENSE_LABELS: Record<string, string> = {
  archiwum_redakcji: "Archiwum redakcji",
  zdjecie_urzedowe: "Zdjęcie urzędowe / miejskie",
  materialy_organizatora: "Materiały od organizatora",
  bank_zdjec_darmowy: "Legalny darmowy bank zdjęć",
  zgoda_autora: "Zgoda autora",
};

export function MediaUploadForm() {
  const [state, formAction, pending] = useActionState<MediaUploadFormState, FormData>(uploadMediaAction, {});

  return (
    <form
      action={formAction}
      className="space-y-3 rounded border border-neutral-200 bg-white p-4"
      encType="multipart/form-data"
    >
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}

      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Plik zdjęcia</label>
        <input name="file" type="file" accept="image/*" required className="w-full text-sm" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Źródło</label>
          <input name="source" required className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Autor</label>
          <input name="author" required className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Podstawa wykorzystania</label>
          <select name="licenseBasis" required className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm">
            {MEDIA_LICENSE_BASES.map((basis) => (
              <option key={basis} value={basis}>
                {LICENSE_LABELS[basis]}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="block text-xs font-medium text-neutral-700">Data pozyskania</label>
          <input name="acquiredAt" type="date" required className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
        </div>
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Notatka do licencji (opcjonalnie)</label>
        <input name="licenseNote" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Podpis (opcjonalnie)</label>
        <input name="caption" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Opis alternatywny (wymagany)</label>
        <input name="altText" required className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>

      <div className="space-y-1">
        <label className="block text-xs font-medium text-neutral-700">Tagi (oddzielone przecinkami)</label>
        <input name="tagNames" className="w-full rounded border border-neutral-300 px-2 py-1.5 text-sm" />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="rounded bg-neutral-900 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50"
      >
        {pending ? "Przesyłanie..." : "Dodaj zdjęcie"}
      </button>
    </form>
  );
}
