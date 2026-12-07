"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireSession } from "@/src/security/session";
import { db } from "@/src/database/client";
import { categories } from "@/src/database/schema";
import { slugify } from "@/src/shared/validation/article";

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(300).optional().or(z.literal("")),
});

export interface CategoryFormState {
  error?: string;
}

export async function createCategoryAction(
  _prevState: CategoryFormState,
  formData: FormData
): Promise<CategoryFormState> {
  await requireSession();
  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    description: formData.get("description") ?? "",
  });

  if (!parsed.success) {
    return { error: "Podaj poprawną nazwę kategorii (min. 2 znaki)." };
  }

  try {
    db.insert(categories)
      .values({
        name: parsed.data.name,
        slug: slugify(parsed.data.name),
        description: parsed.data.description || null,
      })
      .run();
    revalidatePath("/admin/categories");
    return {};
  } catch (err) {
    if (err instanceof Error && err.message.includes("UNIQUE")) {
      return { error: "Kategoria o tej nazwie już istnieje." };
    }
    throw err;
  }
}
