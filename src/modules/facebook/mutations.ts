import { eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { facebookPosts } from "@/src/database/schema";

export function createFacebookPost(articleId: number, postText: string) {
  return db.insert(facebookPosts).values({ articleId, postText, status: "do_opublikowania" }).returning().get();
}

export function markFacebookPostPublishedManually(id: number) {
  db.update(facebookPosts)
    .set({ status: "opublikowany_recznie", publishedAt: new Date().toISOString() })
    .where(eq(facebookPosts.id, id))
    .run();
}

export function markFacebookPostPublishedAutomatically(id: number) {
  db.update(facebookPosts)
    .set({ status: "opublikowany_automatycznie", publishedAt: new Date().toISOString(), isAutomatic: true })
    .where(eq(facebookPosts.id, id))
    .run();
}

export function markFacebookPostError(id: number, errorMessage: string) {
  db.update(facebookPosts).set({ status: "blad", errorMessage }).where(eq(facebookPosts.id, id)).run();
}
