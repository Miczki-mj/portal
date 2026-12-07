import readline from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { eq } from "drizzle-orm";
import { db, sqlite } from "@/src/database/client";
import { users } from "@/src/database/schema";
import { hashPassword } from "@/src/security/password";

async function main() {
  let login = process.env.ADMIN_LOGIN?.trim();
  let password = process.env.ADMIN_PASSWORD;

  if (!login || !password) {
    const rl = readline.createInterface({ input: stdin, output: stdout });
    login = (await rl.question("Login administratora: ")).trim();
    password = await rl.question("Haslo administratora: ");
    rl.close();
  }

  if (!login || !password || password.length < 8) {
    console.error("Login jest wymagany, haslo musi miec co najmniej 8 znakow.");
    process.exit(1);
  }

  const existing = db.select().from(users).where(eq(users.login, login)).get();
  const passwordHash = await hashPassword(password);

  if (existing) {
    db.update(users).set({ passwordHash }).where(eq(users.id, existing.id)).run();
    console.log(`Zaktualizowano haslo dla konta "${login}".`);
  } else {
    db.insert(users).values({ login, passwordHash }).run();
    console.log(`Utworzono konto administratora "${login}".`);
  }

  sqlite.close();
}

main();
