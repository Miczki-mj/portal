import { getFacebookSettings } from "@/src/modules/facebook/settings";
import { listFacebookPosts } from "@/src/modules/facebook/queries";
import { listCategories } from "@/src/modules/articles/queries";
import { FacebookSettingsForm } from "./FacebookSettingsForm";
import { FacebookPostList } from "./FacebookPostList";

export default async function FacebookPage() {
  const settings = getFacebookSettings();
  const posts = listFacebookPosts();
  const categories = listCategories();

  return (
    <div className="space-y-8">
      <h1 className="text-xl font-semibold text-neutral-900">Integracja z Facebookiem</h1>

      <FacebookSettingsForm
        enabled={settings.enabled}
        pageId={settings.pageId}
        hasAccessToken={settings.hasAccessToken}
        autoPublishCategoryIds={settings.autoPublishCategoryIds}
        categories={categories}
      />

      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-neutral-700">Przygotowane posty</h2>
        <FacebookPostList posts={posts} />
      </div>
    </div>
  );
}
