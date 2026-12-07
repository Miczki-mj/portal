import { z } from "zod";

export const loginSchema = z.object({
  login: z.string().trim().min(1, "Login jest wymagany").max(100),
  password: z.string().min(1, "Haslo jest wymagane").max(200),
});

export type LoginInput = z.infer<typeof loginSchema>;
