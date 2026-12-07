import { notFound } from "next/navigation";
import {
  getArticleById,
  getArticleTagNames,
  listArticleVersions,
  listCategories,
} from "@/src/modules/articles/queries";
import { getMediaById, listMedia } from "@/src/modules/media/queries";
import { listAdvertisers, listCampaigns } from "@/src/modules/ads/queries";
import { ArticleForm } from "../ArticleForm";
import { updateArticleAction } from "../actions";
import { VersionHistory } from "./VersionHistory";
import { FeaturedMediaPanel } from "./FeaturedMediaPanel";
import { SponsorshipPanel } from "./SponsorshipPanel";

export default async function EditArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const articleId = Number(id);
  const article = getArticleById(articleId);

  if (!article) notFound();

  const categories = listCategories();
  const tagNames = getArticleTagNames(articleId);
  const versions = listArticleVersions(articleId);
  const featuredMedia = article.featuredMediaId ? getMediaById(article.featuredMediaId) : null;
  const mediaOptions = listMedia().slice(0, 24);
  const advertisers = listAdvertisers();
  const campaigns = listCampaigns();

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="text-xl font-semibold text-neutral-900">Edycja artykułu</h1>
        <p className="text-sm text-neutral-500">{article.title}</p>
      </div>

      <ArticleForm
        action={updateArticleAction.bind(null, articleId)}
        categories={categories}
        submitLabel="Zapisz zmiany"
        initial={{
          id: article.id,
          title: article.title,
          lead: article.lead,
          content: article.content,
          slug: article.slug,
          seoTitle: article.seoTitle ?? "",
          metaDescription: article.metaDescription ?? "",
          keywords: article.keywords ?? "",
          categoryId: article.categoryId,
          status: article.status,
          authorLabel: article.authorLabel,
          eventDate: article.eventDate ?? "",
          tagNames: tagNames.join(", "),
        }}
      />

      <FeaturedMediaPanel
        articleId={articleId}
        featuredMedia={
          featuredMedia
            ? {
                id: featuredMedia.id,
                thumbnailUrl: featuredMedia.urls.thumbnail,
                altText: featuredMedia.altText,
                caption: featuredMedia.caption,
              }
            : null
        }
        mediaOptions={mediaOptions.map((m) => ({ id: m.id, filename: m.filename, thumbnailUrl: m.thumbnailUrl }))}
        videoEmbedUrl={article.videoEmbedUrl ?? ""}
      />

      <SponsorshipPanel
        articleId={articleId}
        isSponsored={article.isSponsored}
        sponsorAdvertiserId={article.sponsorAdvertiserId}
        sponsorCampaignId={article.sponsorCampaignId}
        advertisers={advertisers}
        campaigns={campaigns.map((c) => ({ id: c.id, advertiserId: c.advertiserId, name: c.name }))}
      />

      <VersionHistory articleId={articleId} versions={versions} />
    </div>
  );
}
