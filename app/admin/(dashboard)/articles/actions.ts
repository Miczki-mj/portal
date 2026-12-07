"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/security/session";
import { logAdminAction } from "@/src/security/auditLog";
import { articleInputSchema, articleStatusSchema, slugify } from "@/src/shared/validation/article";
import { videoEmbedUrlSchema } from "@/src/shared/validation/media";
import {
  createArticle,
  updateArticle,
  updateArticleStatus,
  restoreArticleVersion,
  setArticleVideoEmbedUrl,
  setArticleSponsorship,
} from "@/src/modules/articles/mutations";
import { attachFeaturedMedia, detachFeaturedMedia } from "@/src/modules/media/mutations";

export interface ArticleFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
}

function parseFormData(formData: FormData) {
  const tagNamesRaw = (formData.get("tagNames") as string) ?? "";
  const categoryIdRaw = formData.get("categoryId") as string;

  return articleInputSchema.safeParse({
    title: formData.get("title"),
    lead: formData.get("lead"),
    content: formData.get("content"),
    slug: formData.get("slug") || slugify((formData.get("title") as string) ?? ""),
    seoTitle: formData.get("seoTitle") ?? "",
    metaDescription: formData.get("metaDescription") ?? "",
    keywords: formData.get("keywords") ?? "",
    categoryId: categoryIdRaw ? Number(categoryIdRaw) : null,
    status: formData.get("status"),
    authorLabel: formData.get("authorLabel"),
    eventDate: formData.get("eventDate") ?? "",
    tagNames: tagNamesRaw
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    editorNote: formData.get("editorNote") ?? "",
  });
}

export async function createArticleAction(
  _prevState: ArticleFormState,
  formData: FormData
): Promise<ArticleFormState> {
  const session = await requireSession();
  const parsed = parseFormData(formData);

  if (!parsed.success) {
    return {
      error: "Formularz zawiera błędy.",
      fieldErrors: Object.fromEntries(
        parsed.error.issues.map((i) => [i.path.join("."), i.message])
      ),
    };
  }

  try {
    const article = createArticle(parsed.data, session.userId);
    revalidatePath("/admin/articles");
    revalidatePath("/admin");
    redirect(`/admin/articles/${article.id}`);
  } catch (err) {
    if (err instanceof Error && err.message.includes("UNIQUE")) {
      return { error: "Adres URL jest już zajęty przez inny artykuł." };
    }
    throw err;
  }
}

export async function updateArticleAction(
  articleId: number,
  _prevState: ArticleFormState,
  formData: FormData
): Promise<ArticleFormState> {
  const session = await requireSession();
  const parsed = parseFormData(formData);

  if (!parsed.success) {
    return {
      error: "Formularz zawiera błędy.",
      fieldErrors: Object.fromEntries(
        parsed.error.issues.map((i) => [i.path.join("."), i.message])
      ),
    };
  }

  try {
    updateArticle(articleId, parsed.data, session.userId);
    revalidatePath("/admin/articles");
    revalidatePath(`/admin/articles/${articleId}`);
    revalidatePath("/admin");
    return {};
  } catch (err) {
    if (err instanceof Error && err.message.includes("UNIQUE")) {
      return { error: "Adres URL jest już zajęty przez inny artykuł." };
    }
    throw err;
  }
}

export async function changeArticleStatusAction(articleId: number, status: string) {
  const session = await requireSession();
  const parsedStatus = articleStatusSchema.safeParse(status);
  if (!parsedStatus.success) return;
  updateArticleStatus(articleId, parsedStatus.data, session.userId);
  logAdminAction(session.userId, "article_status_changed", `articleId=${articleId} status=${parsedStatus.data}`);
  revalidatePath("/admin/articles");
  revalidatePath("/admin");
}

export async function restoreVersionAction(articleId: number, versionId: number) {
  const session = await requireSession();
  restoreArticleVersion(articleId, versionId, session.userId);
  revalidatePath(`/admin/articles/${articleId}`);
}

export interface VideoEmbedFormState {
  error?: string;
}

export async function setVideoEmbedUrlAction(
  articleId: number,
  _prevState: VideoEmbedFormState,
  formData: FormData
): Promise<VideoEmbedFormState> {
  await requireSession();

  const raw = (formData.get("videoEmbedUrl") as string) ?? "";
  const parsed = videoEmbedUrlSchema.safeParse(raw);

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Nieprawidłowy link." };
  }

  setArticleVideoEmbedUrl(articleId, parsed.data || null);
  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath(`/artykul/${articleId}`);
  return {};
}

export async function attachFeaturedMediaAction(articleId: number, mediaId: number) {
  await requireSession();
  attachFeaturedMedia(articleId, mediaId);
  revalidatePath(`/admin/articles/${articleId}`);
}

export async function detachFeaturedMediaAction(articleId: number) {
  await requireSession();
  detachFeaturedMedia(articleId);
  revalidatePath(`/admin/articles/${articleId}`);
}

export async function setSponsorshipAction(articleId: number, advertiserId: number, campaignId: number | null) {
  await requireSession();
  setArticleSponsorship(articleId, { isSponsored: true, advertiserId, campaignId });
  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath("/");
}

export async function clearSponsorshipAction(articleId: number) {
  await requireSession();
  setArticleSponsorship(articleId, { isSponsored: false });
  revalidatePath(`/admin/articles/${articleId}`);
  revalidatePath("/");
}
