import { desc, eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { facebookPosts, articles } from "@/src/database/schema";

export function listFacebookPosts(limit = 50) {
  return db
    .select({
      id: facebookPosts.id,
      articleId: facebookPosts.articleId,
      articleTitle: articles.title,
      postText: facebookPosts.postText,
      status: facebookPosts.status,
      isAutomatic: facebookPosts.isAutomatic,
      errorMessage: facebookPosts.errorMessage,
      publishedAt: facebookPosts.publishedAt,
      createdAt: facebookPosts.createdAt,
    })
    .from(facebookPosts)
    .innerJoin(articles, eq(facebookPosts.articleId, articles.id))
    .orderBy(desc(facebookPosts.createdAt))
    .limit(limit)
    .all();
}

export function getFacebookPostById(id: number) {
  return db.select().from(facebookPosts).where(eq(facebookPosts.id, id)).get();
}
