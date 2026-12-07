import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import {
  getPublishedArticleBySlug,
  incrementViewCount,
  listRelatedArticles,
} from "@/src/modules/articles/queries";
import { getMediaById } from "@/src/modules/media/queries";
import { getVideoEmbedSrc } from "@/src/modules/media/videoEmbed";
import { recordPageView } from "@/src/modules/analytics/mutations";
import { getAnalyticsSessionId, getTrafficSourceDomain } from "@/src/modules/analytics/request";
import { ReadTimeBeacon } from "@/app/(portal)/ReadTimeBeacon";
import { AdSlot } from "@/app/(portal)/AdSlot";
import { db } from "@/src/database/client";
import { categories } from "@/src/database/schema";
import { eq } from "drizzle-orm";

async function loadArticle(slug: string) {
  return getPublishedArticleBySlug(slug);
}

function isOlderThanOneYear(publishedAt: string): boolean {
  const ONE_YEAR_MS = 365 * 24 * 60 * 60 * 1000;
  return Date.now() - new Date(publishedAt).getTime() > ONE_YEAR_MS;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await loadArticle(slug);
  if (!article) return {};

  return {
    title: article.seoTitle || article.title,
    description: article.metaDescription || article.lead,
  };
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const article = await loadArticle(slug);
  if (!article) notFound();

  incrementViewCount(article.id);

  const categoryRow = article.categoryName
    ? db.select().from(categories).where(eq(categories.name, article.categoryName)).get()
    : null;

  const related = listRelatedArticles(categoryRow?.id ?? null, article.id);
  const isArchived = article.publishedAt ? isOlderThanOneYear(article.publishedAt) : false;
  const featuredMedia = article.featuredMediaId ? getMediaById(article.featuredMediaId) : null;
  const videoEmbedSrc = article.videoEmbedUrl ? getVideoEmbedSrc(article.videoEmbedUrl) : null;

  const sessionId = await getAnalyticsSessionId();
  const trafficSource = await getTrafficSourceDomain();
  recordPageView({ articleId: article.id, categoryId: categoryRow?.id ?? null, sessionId, trafficSource });

  return (
    <article className="mx-auto max-w-2xl space-y-4">
      <ReadTimeBeacon articleId={article.id} sessionId={sessionId} />

      {article.isTestData ? (
        <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-700">
          To jest materiał testowy wykorzystywany w trakcie budowy portalu.
        </p>
      ) : null}

      {isArchived ? (
        <p className="rounded bg-neutral-100 px-3 py-2 text-sm text-neutral-600">
          Archiwum — artykuł opublikowano ponad rok temu, treść może być nieaktualna.
        </p>
      ) : null}

      {article.isSponsored ? (
        <p className="rounded bg-neutral-100 px-3 py-2 text-sm font-medium text-neutral-700">
          Artykuł sponsorowany{article.sponsorAdvertiserName ? ` — ${article.sponsorAdvertiserName}` : ""}
        </p>
      ) : null}

      {article.categorySlug ? (
        <Link
          href={`/kategoria/${article.categorySlug}`}
          className="text-xs font-medium uppercase text-neutral-500 hover:underline"
        >
          {article.categoryName}
        </Link>
      ) : null}

      <h1 className="text-3xl font-bold text-neutral-900">{article.title}</h1>
      <p className="text-lg text-neutral-600">{article.lead}</p>

      <div className="flex items-center gap-3 text-xs text-neutral-400">
        <span>{article.authorLabel}</span>
        <span>•</span>
        <time>{article.publishedAt ? new Date(article.publishedAt).toLocaleString("pl-PL") : ""}</time>
        {article.updatedAt !== article.createdAt ? (
          <>
            <span>•</span>
            <span>Zaktualizowano: {new Date(article.updatedAt).toLocaleString("pl-PL")}</span>
          </>
        ) : null}
      </div>

      {featuredMedia ? (
        <figure className="space-y-1">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={featuredMedia.urls.full}
            alt={featuredMedia.altText}
            className="w-full rounded"
            width={featuredMedia.width}
            height={featuredMedia.height}
          />
          {featuredMedia.caption ? (
            <figcaption className="text-xs text-neutral-500">
              {featuredMedia.caption} — {featuredMedia.license.source}
            </figcaption>
          ) : null}
        </figure>
      ) : null}

      <div
        className="prose prose-neutral max-w-none"
        dangerouslySetInnerHTML={{ __html: article.content }}
      />

      <AdSlot placement="w_artykule" categoryId={categoryRow?.id ?? null} />

      {videoEmbedSrc ? (
        <div className="aspect-video w-full overflow-hidden rounded border border-neutral-200">
          <iframe
            src={videoEmbedSrc}
            className="h-full w-full"
            sandbox="allow-scripts allow-same-origin allow-presentation"
            allow="encrypted-media; picture-in-picture"
            loading="lazy"
            title="Film"
          />
        </div>
      ) : null}

      <AdSlot placement="miedzy_artykulami" categoryId={categoryRow?.id ?? null} />

      {related.length > 0 ? (
        <div className="mt-8 border-t border-neutral-200 pt-4">
          <h2 className="text-sm font-semibold text-neutral-700">Powiązane artykuły</h2>
          <ul className="mt-2 space-y-1">
            {related.map((r) => (
              <li key={r.id}>
                <Link href={`/artykul/${r.slug}`} className="text-sm text-neutral-700 hover:underline">
                  {r.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </article>
  );
}
