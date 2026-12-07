import { z } from "zod";
import { CLASSIFIED_CATEGORIES } from "@/src/database/schema";

const MAX_LINKS = 1;

function countLinks(text: string): number {
  return (text.match(/https?:\/\//gi) ?? []).length;
}

/**
 * Podstawowa ochrona przed spamem (prompt.md: "ograniczyć przesyłanie
 * spamu, złośliwych linków i niedozwolonych treści"): limit liczby linków
 * w treści. Dodatkowo formularz publiczny używa pola-pułapki (honeypot),
 * sprawdzanego osobno w akcji serwera, nie tutaj.
 */
export const classifiedInputSchema = z.object({
  title: z.string().trim().min(3, "Tytuł musi mieć co najmniej 3 znaki").max(150),
  content: z
    .string()
    .trim()
    .min(10, "Treść musi mieć co najmniej 10 znaków")
    .max(3000)
    .refine((text) => countLinks(text) <= MAX_LINKS, {
      message: `Treść może zawierać maksymalnie ${MAX_LINKS} link.`,
    }),
  category: z.enum(CLASSIFIED_CATEGORIES),
  contactInfo: z.string().trim().min(3, "Podaj dane kontaktowe").max(300),
});

export type ClassifiedInput = z.infer<typeof classifiedInputSchema>;
