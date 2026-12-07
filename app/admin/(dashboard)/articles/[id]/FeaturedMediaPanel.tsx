"use client";

import { useActionState, useTransition } from "react";
import Link from "next/link";
import {
  attachFeaturedMediaAction,
  detachFeaturedMediaAction,
  setVideoEmbedUrlAction,
  type VideoEmbedFormState,
} from "../actions";

interface MediaOption {
  id: number;
  filename: string;
  thumbnailUrl: string;
}

interface FeaturedMediaPanelProps {
  articleId: number;
  featuredMedia: { id: number; thumbnailUrl: string; altText: string; caption: string | null } | null;
  mediaOptions: MediaOption[];
  videoEmbedUrl: string;
}

export function FeaturedMediaPanel({ articleId, featuredMedia, mediaOptions, videoEmbedUrl }: FeaturedMediaPanelProps) {
  const [isPending, startTransition] = useTransition();
  const [videoState, videoAction, videoPending] = useActionState<VideoEmbedFormState, FormData>(
    setVideoEmbedUrlAction.bind(null, articleId),
    {}
  );

  return (
    <div className="space-y-4 border-t border-neutral-200 pt-6">
      <h2 className="text-sm font-semibold text-neutral-700">Zdjęcie główne i wideo</h2>

      {featuredMedia ? (
        <div className="flex items-center gap-3 rounded border border-neutral-200 bg-white p-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={featuredMedia.thumbnailUrl} alt={featuredMedia.altText} className="h-16 w-24 rounded object-cover" />
          <div className="flex-1 text-sm">
            <p className="text-neutral-800">{featuredMedia.caption ?? featuredMedia.altText}</p>
            <p className="text-xs text-neutral-500">{featuredMedia.altText}</p>
          </div>
          <button
            disabled={isPending}
            onClick={() => startTransition(() => detachFeaturedMediaAction(articleId))}
            className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
          >
            Odepnij
          </button>
        </div>
      ) : (
        <p className="text-sm text-neutral-500">Brak przypiętego zdjęcia głównego.</p>
      )}

      <div className="space-y-2">
        <p className="text-xs font-medium text-neutral-700">Wybierz z biblioteki zdjęć</p>
        <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
          {mediaOptions.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={isPending}
              onClick={() => startTransition(() => attachFeaturedMediaAction(articleId, m.id))}
              className="overflow-hidden rounded border border-neutral-200 hover:border-neutral-900"
              title={m.filename}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={m.thumbnailUrl} alt={m.filename} className="h-16 w-full object-cover" />
            </button>
          ))}
          {mediaOptions.length === 0 ? (
            <p className="col-span-full text-xs text-neutral-400">Biblioteka jest pusta.</p>
          ) : null}
        </div>
        <Link href="/admin/media" className="text-xs underline">
          Zarządzaj biblioteką zdjęć
        </Link>
      </div>

      <form action={videoAction} className="space-y-1">
        <label className="block text-sm font-medium text-neutral-700">
          Link do filmu (YouTube / Vimeo / Facebook Watch)
        </label>
        <div className="flex gap-2">
          <input
            name="videoEmbedUrl"
            defaultValue={videoEmbedUrl}
            placeholder="https://www.youtube.com/watch?v=..."
            className="flex-1 rounded border border-neutral-300 px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={videoPending}
            className="rounded border border-neutral-300 px-3 py-2 text-sm hover:bg-neutral-100 disabled:opacity-50"
          >
            Zapisz
          </button>
        </div>
        {videoState.error ? <p className="text-xs text-red-600">{videoState.error}</p> : null}
      </form>
    </div>
  );
}
