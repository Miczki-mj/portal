import { z } from "zod";
import { APPROVAL_STATUSES } from "@/src/database/schema";

export const eventInputSchema = z.object({
  title: z.string().trim().min(3, "Tytuł musi mieć co najmniej 3 znaki").max(200),
  description: z.string().trim().min(5, "Opis musi mieć co najmniej 5 znaków").max(2000),
  startsAt: z.string().trim().min(1, "Data i godzina są wymagane"),
  endsAt: z.string().trim().optional().or(z.literal("")),
  location: z.string().trim().min(2, "Miejsce jest wymagane").max(200),
  organizer: z.string().trim().max(200).optional().or(z.literal("")),
  sourceUrl: z
    .string()
    .trim()
    .max(500)
    .optional()
    .or(z.literal(""))
    .refine((v) => !v || v.startsWith("http://") || v.startsWith("https://"), {
      message: "Link do źródła musi zaczynać się od http:// lub https://",
    }),
  status: z.enum(APPROVAL_STATUSES).optional().default("oczekuje"),
});

export type EventInput = z.infer<typeof eventInputSchema>;
