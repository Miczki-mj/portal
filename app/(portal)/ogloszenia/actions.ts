"use server";

import { revalidatePath } from "next/cache";
import { classifiedInputSchema } from "@/src/shared/validation/classified";
import { createClassified } from "@/src/modules/classifieds/mutations";

export interface ClassifiedSubmitFormState {
  error?: string;
  success?: boolean;
}

/**
 * Formularz publiczny (prompt.md pkt 10 — dostępny lokalnie w środowisku
 * testowym). Pole "website" jest pułapką na boty (honeypot): niewidoczne
 * dla człowieka w CSS, wypełnione tylko przez automaty — wypełnione pole
 * oznacza spam i zgłoszenie jest po cichu odrzucane, bez informowania bota.
 */
export async function submitClassifiedAction(
  _prevState: ClassifiedSubmitFormState,
  formData: FormData
): Promise<ClassifiedSubmitFormState> {
  const honeypot = (formData.get("website") as string) ?? "";
  if (honeypot.trim() !== "") {
    return { success: true }; // cichy "sukces" dla bota, zgłoszenie nigdy nie jest zapisane
  }

  const parsed = classifiedInputSchema.safeParse({
    title: formData.get("title"),
    content: formData.get("content"),
    category: formData.get("category"),
    contactInfo: formData.get("contactInfo"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formularz zawiera błędy." };
  }

  createClassified(parsed.data);
  revalidatePath("/ogloszenia");
  return { success: true };
}
