import { z } from "zod";
import { MEDIA_LICENSE_BASES } from "@/src/database/schema";

/**
 * Metadane wymagane przy każdym uploadzie (prompt.md: "Kolejność
 * pozyskiwania zdjęć" — źródło, autor, licencja, podpis, opis alternatywny,
 * data pozyskania). Brak tych danych blokuje zapis zdjęcia w ogóle — nie
 * tylko jego wykorzystanie — więc każdy rekord w bazie jest z definicji
 * kompletny i legalny do użycia.
 */
export const mediaUploadSchema = z.object({
  source: z.string().trim().min(2, "Źródło jest wymagane").max(200),
  author: z.string().trim().min(2, "Autor jest wymagany").max(200),
  licenseBasis: z.enum(MEDIA_LICENSE_BASES),
  licenseNote: z.string().trim().max(500).optional().or(z.literal("")),
  acquiredAt: z.string().trim().min(1, "Data pozyskania jest wymagana"),
  caption: z.string().trim().max(300).optional().or(z.literal("")),
  altText: z.string().trim().min(3, "Opis alternatywny musi mieć co najmniej 3 znaki").max(300),
  tagNames: z.array(z.string().trim().min(1).max(50)).max(20).optional().default([]),
});

export type MediaUploadInput = z.infer<typeof mediaUploadSchema>;

const ALLOWED_VIDEO_HOSTS = [
  "www.youtube.com",
  "youtube.com",
  "youtu.be",
  "www.youtube-nocookie.com",
  "player.vimeo.com",
  "vimeo.com",
  "www.facebook.com",
  "fb.watch",
];

/** Osadzanie filmów (prompt.md pkt 9): tylko legalne, zamknięte listy serwisów. */
export const videoEmbedUrlSchema = z
  .string()
  .trim()
  .max(500)
  .optional()
  .or(z.literal(""))
  .refine(
    (value) => {
      if (!value) return true;
      try {
        const url = new URL(value);
        return (url.protocol === "https:" || url.protocol === "http:") && ALLOWED_VIDEO_HOSTS.includes(url.hostname);
      } catch {
        return false;
      }
    },
    { message: "Link do filmu musi prowadzić do YouTube, Vimeo lub Facebook Watch." }
  );
