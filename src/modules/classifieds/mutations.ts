import { eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { classifieds } from "@/src/database/schema";
import type { ClassifiedInput } from "@/src/shared/validation/classified";

/** Ogłoszenie zawsze wymaga akceptacji — brak ścieżki automatycznej publikacji (prompt.md pkt 10). */
export function createClassified(input: ClassifiedInput) {
  return db
    .insert(classifieds)
    .values({
      title: input.title,
      content: input.content,
      category: input.category,
      contactInfo: input.contactInfo,
      status: "oczekuje",
    })
    .returning()
    .get();
}

export function approveClassified(id: number) {
  db.update(classifieds).set({ status: "zatwierdzone", rejectionReason: null }).where(eq(classifieds.id, id)).run();
}

export function rejectClassified(id: number, reason: string) {
  db.update(classifieds).set({ status: "odrzucone", rejectionReason: reason }).where(eq(classifieds.id, id)).run();
}

export function deleteClassified(id: number) {
  db.delete(classifieds).where(eq(classifieds.id, id)).run();
}
