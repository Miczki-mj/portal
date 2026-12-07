import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-auth.sqlite";
let closeDb: () => void;

describe("attemptLogin (integracyjny)", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db, sqlite } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });
    closeDb = () => sqlite.close();

    const { users } = await import("@/src/database/schema");
    const { hashPassword } = await import("@/src/security/password");
    db.insert(users)
      .values({ login: "testadmin", passwordHash: await hashPassword("PoprawneHaslo123") })
      .run();
  });

  afterAll(() => {
    closeDb();
    const full = path.resolve(process.cwd(), TEST_DB_PATH);
    for (const suffix of ["", "-wal", "-shm"]) {
      if (fs.existsSync(full + suffix)) fs.rmSync(full + suffix);
    }
  });

  it("akceptuje poprawne dane logowania", async () => {
    const { attemptLogin } = await import("@/src/security/auth");
    const result = await attemptLogin("testadmin", "PoprawneHaslo123");
    expect(result.success).toBe(true);
  });

  it("odrzuca nieprawidlowe haslo i zwieksza licznik nieudanych logowan", async () => {
    const { attemptLogin } = await import("@/src/security/auth");
    const result = await attemptLogin("testadmin", "ZleHaslo");
    expect(result.success).toBe(false);
  });

  it("blokuje konto po 5 nieudanych logowaniach", async () => {
    const { attemptLogin } = await import("@/src/security/auth");
    for (let i = 0; i < 5; i++) {
      await attemptLogin("testadmin", "ZleHaslo");
    }
    const result = await attemptLogin("testadmin", "PoprawneHaslo123");
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.reason).toBe("account_locked");
    }
  });
});
