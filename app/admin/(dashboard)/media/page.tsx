import { listMedia } from "@/src/modules/media/queries";
import { MediaUploadForm } from "./MediaUploadForm";
import { MediaGrid } from "./MediaGrid";

export default async function MediaLibraryPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const items = listMedia(q);

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold text-neutral-900">Biblioteka zdjęć</h1>

      <MediaUploadForm />

      <form className="flex gap-2">
        <input
          name="q"
          defaultValue={q ?? ""}
          placeholder="Szukaj po nazwie lub podpisie..."
          className="w-full max-w-sm rounded border border-neutral-300 px-3 py-1.5 text-sm"
        />
        <button type="submit" className="rounded border border-neutral-300 px-3 py-1.5 text-sm hover:bg-neutral-100">
          Szukaj
        </button>
      </form>

      <MediaGrid items={items} />
    </div>
  );
}
