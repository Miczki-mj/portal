import { getArticleById } from "@/src/modules/articles/queries";
import { createFacebookPost, markFacebookPostPublishedAutomatically, markFacebookPostError } from "./mutations";
import { getFacebookSettings, getFacebookAccessToken } from "./settings";
import { publishPostToFacebookPage, FacebookApiError } from "@/src/providers/facebook";
import { createNotification } from "@/src/modules/notifications/mutations";

export interface PreparedFacebookPost {
  id: number;
}

/**
 * Przygotowuje gotowy post do Facebooka dla zaakceptowanego artykułu —
 * działa zawsze, niezależnie od tego, czy moduł automatycznej publikacji
 * jest włączony ("Jeśli bezpłatna i zgodna z zasadami Meta integracja nie
 * będzie dostępna, system ma generować gotowe posty do ręcznego
 * skopiowania" — prompt.md pkt 13). Zwraca `null`, gdy artykuł nie ma
 * wygenerowanej treści posta (np. dodany ręcznie przez administratora).
 */
export function preparePostForArticle(articleId: number): PreparedFacebookPost | null {
  const article = getArticleById(articleId);
  if (!article?.facebookPostDraft) return null;

  const post = createFacebookPost(articleId, article.facebookPostDraft);
  return { id: post.id };
}

/**
 * Automatyczna publikacja — TYLKO gdy moduł jest wyraźnie włączony przez
 * administratora, kategoria artykułu jest na dozwolonej liście, i jest
 * skonfigurowany token/page ID. W każdym innym przypadku post zostaje
 * `do_opublikowania` (do ręcznego skopiowania) — nigdy błąd, nigdy crash.
 */
export async function maybeAutoPublishToFacebook(facebookPostId: number): Promise<void> {
  const settings = getFacebookSettings();
  if (!settings.enabled || !settings.pageId || !settings.hasAccessToken) return;

  const { getFacebookPostById } = await import("./queries");
  const post = getFacebookPostById(facebookPostId);
  if (!post) return;

  const article = getArticleById(post.articleId);
  if (!article?.categoryId || !settings.autoPublishCategoryIds.includes(article.categoryId)) return;

  try {
    const accessToken = getFacebookAccessToken();
    if (!accessToken) return;

    await publishPostToFacebookPage({ pageId: settings.pageId, accessToken, message: post.postText });
    markFacebookPostPublishedAutomatically(post.id);
  } catch (error) {
    const message = error instanceof FacebookApiError || error instanceof Error ? error.message : "Nieznany błąd Graph API";
    markFacebookPostError(post.id, message);
    createNotification({
      type: "problem_systemowy",
      title: "Błąd automatycznej publikacji na Facebooku",
      message,
      link: "/admin/facebook",
    });
  }
}
