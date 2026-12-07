import { z } from "zod";

const envSchema = z.object({
  HOST: z.string().default("127.0.0.1"),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_PATH: z.string().default("./data/database/projekt-bb.sqlite"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET musi miec co najmniej 32 znaki"),
  SESSION_IDLE_TIMEOUT_MINUTES: z.coerce.number().int().positive().default(30),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
});

export type Env = z.infer<typeof envSchema>;

function loadEnv(): Env {
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error(
      `Nieprawidlowa konfiguracja srodowiska:\n${parsed.error.issues
        .map((i) => `- ${i.path.join(".")}: ${i.message}`)
        .join("\n")}`
    );
  }
  if (parsed.data.HOST !== "127.0.0.1" && parsed.data.HOST !== "localhost") {
    throw new Error(
      "Niedozwolona wartosc HOST: Projekt BB moze nasluchiwac wylacznie na localhost (127.0.0.1)."
    );
  }
  return parsed.data;
}

export const env = loadEnv();
