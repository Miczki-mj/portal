"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/src/security/session";
import { logAdminAction } from "@/src/security/auditLog";
import { mediaUploadSchema } from "@/src/shared/validation/media";
import { saveUploadedImage, UnsupportedImageError, UploadTooLargeError } from "@/src/modules/media/storage";
import { createMediaWithLicense, deleteMedia } from "@/src/modules/media/mutations";

export interface MediaUploadFormState {
  error?: string;
}

export async function uploadMediaAction(
  _prevState: MediaUploadFormState,
  formData: FormData
): Promise<MediaUploadFormState> {
  const session = await requireSession();

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Wybierz plik zdjęcia." };
  }
  if (!file.type.startsWith("image/")) {
    return { error: "Nieobsługiwany typ pliku — wymagany obraz." };
  }

  const tagNamesRaw = (formData.get("tagNames") as string) ?? "";
  const parsed = mediaUploadSchema.safeParse({
    source: formData.get("source"),
    author: formData.get("author"),
    licenseBasis: formData.get("licenseBasis"),
    licenseNote: formData.get("licenseNote") ?? "",
    acquiredAt: formData.get("acquiredAt"),
    caption: formData.get("caption") ?? "",
    altText: formData.get("altText"),
    tagNames: tagNamesRaw.split(",").map((t) => t.trim()).filter(Boolean),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Formularz zawiera błędy." };
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const saved = await saveUploadedImage(buffer, file.name);
    createMediaWithLicense(parsed.data, saved, session.userId);
  } catch (err) {
    if (err instanceof UploadTooLargeError || err instanceof UnsupportedImageError) {
      return { error: err.message };
    }
    throw err;
  }

  revalidatePath("/admin/media");
  return {};
}

export async function deleteMediaAction(mediaId: number) {
  const session = await requireSession();
  deleteMedia(mediaId);
  logAdminAction(session.userId, "media_deleted", `mediaId=${mediaId}`);
  revalidatePath("/admin/media");
}
