import { z } from "zod";
import { ARTICLE_STATUSES } from "@/src/database/schema";

export const articleStatusSchema = z.enum(ARTICLE_STATUSES);

export const articleInputSchema = z.object({
  title: z.string().trim().min(3, "Tytul musi miec co najmniej 3 znaki").max(200),
  lead: z.string().trim().min(10, "Lead musi miec co najmniej 10 znakow").max(500),
  content: z.string().trim().min(20, "Trzesc musi miec co najmniej 20 znakow"),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(200)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Adres URL moze zawierac tylko male litery, cyfry i myslniki"),
  seoTitle: z.string().trim().max(70).optional().or(z.literal("")),
  metaDescription: z.string().trim().max(160).optional().or(z.literal("")),
  keywords: z.string().trim().max(300).optional().or(z.literal("")),
  categoryId: z.coerce.number().int().positive().nullable().optional(),
  status: articleStatusSchema,
  authorLabel: z.enum([
    "Redakcja Projekt BB",
    "Opracowanie wlasne",
    "Informacja prasowa",
    "Material partnerski",
  ]),
  eventDate: z.string().trim().max(40).optional().or(z.literal("")),
  tagNames: z.array(z.string().trim().min(1).max(50)).max(20).optional().default([]),
  editorNote: z.string().trim().max(500).optional().or(z.literal("")),
});

export type ArticleInput = z.infer<typeof articleInputSchema>;

const POLISH_LETTER_MAP: Record<string, string> = {
  ł: "l",
  Ł: "L",
};

export function slugify(input: string): string {
  const withoutPolishLetters = input.replace(/[łŁ]/g, (ch) => POLISH_LETTER_MAP[ch]);
  return withoutPolishLetters
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
