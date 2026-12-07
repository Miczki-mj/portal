import { notFound } from "next/navigation";
import Link from "next/link";
import { getMediaById, listMediaUsageHistory } from "@/src/modules/media/queries";

const LICENSE_LABELS: Record<string, string> = {
  archiwum_redakcji: "Archiwum redakcji",
  zdjecie_urzedowe: "Zdjęcie urzędowe / miejskie",
  materialy_organizatora: "Materiały od organizatora",
  bank_zdjec_darmowy: "Legalny darmowy bank zdjęć",
  zgoda_autora: "Zgoda autora",
};

export default async function MediaDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const media = getMediaById(Number(id));
  if (!media) notFound();

  const usage = listMediaUsageHistory(media.id);

  return (
    <div className="max-w-3xl space-y-6">
      <Link href="/admin/media" className="text-sm underline">
        ← Wróć do biblioteki
      </Link>

      <h1 className="text-xl font-semibold text-neutral-900">{media.caption ?? media.filename}</h1>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={media.urls.full} alt={media.altText} className="w-full rounded border border-neutral-200" />

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-xs text-neutral-500">Opis alternatywny</dt>
          <dd className="text-neutral-800">{media.altText}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500">Wymiary</dt>
          <dd className="text-neutral-800">
            {media.width}×{media.height} px, {Math.round(media.fileSizeBytes / 1024)} KB
          </dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500">Źródło</dt>
          <dd className="text-neutral-800">{media.license.source}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500">Autor</dt>
          <dd className="text-neutral-800">{media.license.author}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500">Podstawa licencji</dt>
          <dd className="text-neutral-800">{LICENSE_LABELS[media.license.licenseBasis]}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500">Data pozyskania</dt>
          <dd className="text-neutral-800">{media.license.acquiredAt}</dd>
        </div>
        {media.license.licenseNote ? (
          <div className="col-span-2">
            <dt className="text-xs text-neutral-500">Notatka do licencji</dt>
            <dd className="text-neutral-800">{media.license.licenseNote}</dd>
          </div>
        ) : null}
        {media.tagNames.length > 0 ? (
          <div className="col-span-2">
            <dt className="text-xs text-neutral-500">Tagi</dt>
            <dd className="text-neutral-800">{media.tagNames.join(", ")}</dd>
          </div>
        ) : null}
      </dl>

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-neutral-700">Historia użycia ({usage.length})</h2>
        {usage.length === 0 ? (
          <p className="text-sm text-neutral-400">To zdjęcie nie było jeszcze użyte w żadnym artykule.</p>
        ) : (
          <ul className="divide-y divide-neutral-100 rounded border border-neutral-200 bg-white">
            {usage.map((u, i) => (
              <li key={i} className="flex items-center justify-between px-3 py-2 text-sm">
                <Link href={`/admin/articles/${u.articleId}`} className="underline">
                  {u.articleTitle}
                </Link>
                <span className="text-xs text-neutral-500">
                  {new Date(u.attachedAt).toLocaleString("pl-PL")}
                  {u.detachedAt ? " (odpięte)" : ""}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
