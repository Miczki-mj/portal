import { z } from "zod";
import { SOURCE_TYPES, SOURCE_STATUSES } from "@/src/database/schema";

export const sourceInputSchema = z.object({
  name: z.string().trim().min(2, "Nazwa musi mieć co najmniej 2 znaki").max(150),
  url: z
    .string()
    .trim()
    .url("Podaj poprawny adres URL")
    .refine((url) => url.startsWith("https://") || url.startsWith("http://"), {
      message: "Adres musi zaczynać się od http:// lub https://",
    }),
  type: z.enum(SOURCE_TYPES),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  status: z.enum(SOURCE_STATUSES).optional().default("aktywne"),
});

export type SourceInput = z.infer<typeof sourceInputSchema>;
