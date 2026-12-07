import { and, desc, eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { classifieds } from "@/src/database/schema";
import type { CLASSIFIED_CATEGORIES } from "@/src/database/schema";

export function listClassifiedsForModeration() {
  return db.select().from(classifieds).orderBy(desc(classifieds.createdAt)).all();
}

export function getClassifiedById(id: number) {
  return db.select().from(classifieds).where(eq(classifieds.id, id)).get();
}

export function listApprovedClassifieds(category?: (typeof CLASSIFIED_CATEGORIES)[number]) {
  const conditions = category
    ? and(eq(classifieds.status, "zatwierdzone"), eq(classifieds.category, category))
    : eq(classifieds.status, "zatwierdzone");

  return db.select().from(classifieds).where(conditions).orderBy(desc(classifieds.createdAt)).all();
}
