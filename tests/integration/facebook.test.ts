import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-facebook.sqlite";
let closeDb: () => void;
const createdTokenRefs: string[] = [];

const publishMock = vi.fn();
vi.mock("@/src/providers/facebook", () => ({
  publishPostToFacebookPage: (...args: unknown[]) => publishMock(...args),
  FacebookApiError: class FacebookApiError extends Error {},
}));

describe("Moduł Meta / Facebook (integracyjny)", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db, sqlite } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });
    closeDb = () => sqlite.close();
  });

  afterEach(() => {
    publishMock.mockReset();
  });

  afterAll(async () => {
    const { deleteProviderKey } = await import("@/src/security/apiKeys");
    for (const ref of createdTokenRefs) deleteProviderKey(ref);

    closeDb();
    const full = path.resolve(process.cwd(), TEST_DB_PATH);
    for (const suffix of ["", "-wal", "-shm"]) {
      if (fs.existsSync(full + suffix)) fs.rmSync(full + suffix);
    }
  });

  it("moduł jest wyłączony domyślnie", async () => {
    const { getFacebookSettings } = await import("@/src/modules/facebook/settings");
    expect(getFacebookSettings().enabled).toBe(false);
  });

  it("przygotowuje gotowy post do skopiowania niezależnie od tego, czy moduł jest włączony", async () => {
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { preparePostForArticle } = await import("@/src/modules/facebook/service");
    const { getFacebookPostById } = await import("@/src/modules/facebook/queries");

    const article = createAgentArticle({
      title: "Komunikat testowy",
      lead: "Lead.",
      content: "Treść.",
      authorLabel: "Opracowanie wlasne",
      facebookPostDraft: "Sprawdź nasz najnowszy artykuł!",
    });

    const prepared = preparePostForArticle(article.id);
    expect(prepared).not.toBeNull();

    const post = getFacebookPostById(prepared!.id);
    expect(post?.status).toBe("do_opublikowania");
    expect(post?.postText).toBe("Sprawdź nasz najnowszy artykuł!");
  });

  it("zwraca null gdy artykuł nie ma wygenerowanej treści posta", async () => {
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { preparePostForArticle } = await import("@/src/modules/facebook/service");

    const article = createAgentArticle({
      title: "Artykuł bez posta FB",
      lead: "Lead.",
      content: "Treść.",
      authorLabel: "Opracowanie wlasne",
    });

    expect(preparePostForArticle(article.id)).toBeNull();
  });

  it("nie publikuje automatycznie, gdy moduł jest wyłączony — mimo dostępnych danych", async () => {
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { preparePostForArticle, maybeAutoPublishToFacebook } = await import("@/src/modules/facebook/service");
    const { getFacebookPostById } = await import("@/src/modules/facebook/queries");
    const { setFacebookPageId, setFacebookAccessToken } = await import("@/src/modules/facebook/settings");

    setFacebookPageId("123456");
    const { getSetting } = await import("@/src/modules/settings/queries");
    setFacebookAccessToken("test-token");
    const ref = getSetting("facebook_access_token_ref");
    if (ref) createdTokenRefs.push(ref);

    const article = createAgentArticle({
      title: "Artykuł z gotowym postem",
      lead: "Lead.",
      content: "Treść.",
      authorLabel: "Opracowanie wlasne",
      facebookPostDraft: "Post gotowy do publikacji",
    });

    const prepared = preparePostForArticle(article.id)!;
    await maybeAutoPublishToFacebook(prepared.id);

    expect(publishMock).not.toHaveBeenCalled();
    expect(getFacebookPostById(prepared.id)?.status).toBe("do_opublikowania");
  });

  it("publikuje automatycznie tylko gdy moduł włączony i kategoria jest dozwolona", async () => {
    const { db } = await import("@/src/database/client");
    const { categories } = await import("@/src/database/schema");
    const { preparePostForArticle, maybeAutoPublishToFacebook } = await import("@/src/modules/facebook/service");
    const { getFacebookPostById } = await import("@/src/modules/facebook/queries");
    const {
      setFacebookEnabled,
      setFacebookAutoPublishCategories,
    } = await import("@/src/modules/facebook/settings");

    const category = db.insert(categories).values({ name: "Wydarzenia miejskie", slug: "wydarzenia-miejskie" }).returning().get();
    setFacebookEnabled(true);
    setFacebookAutoPublishCategories([category.id]);

    publishMock.mockResolvedValueOnce({ postId: "fb-123" });

    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const article = createAgentArticle({
      title: "Artykuł z dozwolonej kategorii",
      lead: "Lead.",
      content: "Treść.",
      authorLabel: "Opracowanie wlasne",
      facebookPostDraft: "Post do auto-publikacji",
    });

    // createAgentArticle nie przyjmuje categoryId — ustawiamy je bezpośrednio.
    const { articles } = await import("@/src/database/schema");
    const { eq } = await import("drizzle-orm");
    db.update(articles).set({ categoryId: category.id }).where(eq(articles.id, article.id)).run();

    const prepared = preparePostForArticle(article.id)!;
    await maybeAutoPublishToFacebook(prepared.id);

    expect(publishMock).toHaveBeenCalledTimes(1);
    expect(getFacebookPostById(prepared.id)?.status).toBe("opublikowany_automatycznie");
  });

  it("błąd Graph API jest przechwycony, zapisany, i nigdy nie rzuca wyjątku", async () => {
    const { createAgentArticle } = await import("@/src/modules/articles/mutations");
    const { preparePostForArticle, maybeAutoPublishToFacebook } = await import("@/src/modules/facebook/service");
    const { getFacebookPostById } = await import("@/src/modules/facebook/queries");
    const { db } = await import("@/src/database/client");
    const { articles } = await import("@/src/database/schema");
    const { eq } = await import("drizzle-orm");
    const { getFacebookSettings } = await import("@/src/modules/facebook/settings");

    const settings = getFacebookSettings();
    const categoryId = settings.autoPublishCategoryIds[0];

    publishMock.mockRejectedValueOnce(new Error("Graph API: invalid token"));

    const article = createAgentArticle({
      title: "Artykuł z błędem publikacji",
      lead: "Lead.",
      content: "Treść.",
      authorLabel: "Opracowanie wlasne",
      facebookPostDraft: "Ten post się nie opublikuje",
    });
    db.update(articles).set({ categoryId }).where(eq(articles.id, article.id)).run();

    const prepared = preparePostForArticle(article.id)!;
    await expect(maybeAutoPublishToFacebook(prepared.id)).resolves.not.toThrow();

    const post = getFacebookPostById(prepared.id);
    expect(post?.status).toBe("blad");
    expect(post?.errorMessage).toContain("invalid token");
  });
});
