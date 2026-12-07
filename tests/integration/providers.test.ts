import { describe, it, expect, beforeAll, afterAll } from "vitest";
import fs from "node:fs";
import path from "node:path";

const TEST_DB_PATH = "./data/database/test-providers.sqlite";
let closeDb: () => void;
const createdRefs: string[] = [];

describe("rejestr dostawców AI (integracyjny)", () => {
  beforeAll(async () => {
    process.env.SESSION_SECRET = "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH = TEST_DB_PATH;

    const { migrate } = await import("drizzle-orm/better-sqlite3/migrator");
    const { db, sqlite } = await import("@/src/database/client");
    migrate(db, { migrationsFolder: "./src/database/migrations" });
    closeDb = () => sqlite.close();
  });

  afterAll(async () => {
    const { deleteProviderKey } = await import("@/src/security/apiKeys");
    for (const ref of createdRefs) deleteProviderKey(ref);

    closeDb();
    const full = path.resolve(process.cwd(), TEST_DB_PATH);
    for (const suffix of ["", "-wal", "-shm"]) {
      if (fs.existsSync(full + suffix)) fs.rmSync(full + suffix);
    }
  });

  it("nigdy nie wybiera płatnego dostawcy bez wyraźnej zgody allowPaid", async () => {
    const { createProvider, setProviderStatus, selectProvider, NoProviderAvailableError } = await import(
      "@/src/providers/registry"
    );

    const paid = createProvider({ name: "Płatny bez zgody", type: "openai", apiKey: "sk-paid-key", isPaid: true, allowPaid: false });
    if (paid.credentialRef) createdRefs.push(paid.credentialRef);
    setProviderStatus(paid.id, "aktywny");

    expect(() => selectProvider()).toThrow(NoProviderAvailableError);
  });

  it("wybiera darmowego dostawcę nawet gdy płatny ma wyższy priorytet", async () => {
    const { createProvider, setProviderStatus, selectProvider } = await import("@/src/providers/registry");

    const paid = createProvider({
      name: "Płatny z priorytetem",
      type: "openai",
      apiKey: "sk-paid-key-2",
      isPaid: true,
      allowPaid: false,
      priority: 1,
    });
    if (paid.credentialRef) createdRefs.push(paid.credentialRef);
    setProviderStatus(paid.id, "aktywny");

    const free = createProvider({ name: "Darmowy", type: "local", priority: 50 });
    setProviderStatus(free.id, "aktywny");

    const selected = selectProvider();
    expect(selected.name).toBe("Darmowy");
  });

  it("zwraca klucz dla dostawcy płatnego dopiero po włączeniu allowPaid", async () => {
    const { createProvider, setProviderStatus, getProviderKey, PaidProviderNotAllowedError } = await import(
      "@/src/providers/registry"
    );

    const paid = createProvider({ name: "Płatny z API key", type: "openai", apiKey: "sk-real-key-123456", isPaid: true, allowPaid: false });
    if (paid.credentialRef) createdRefs.push(paid.credentialRef);
    setProviderStatus(paid.id, "aktywny");

    expect(() => getProviderKey(paid)).toThrow(PaidProviderNotAllowedError);

    const allowed = { ...paid, allowPaid: true };
    expect(getProviderKey(allowed)).toBe("sk-real-key-123456");
  });

  it("pomija dostawcę który przekroczył dzienny limit", async () => {
    const { createProvider, setProviderStatus, selectProvider, recordUsage } = await import(
      "@/src/providers/registry"
    );

    const limited = createProvider({ name: "Limitowany", type: "local", priority: 1, dailyLimit: 1 });
    setProviderStatus(limited.id, "aktywny");
    recordUsage(limited.id, { requestCount: 1 });

    const fallback = createProvider({ name: "Zapasowy", type: "local", priority: 2 });
    setProviderStatus(fallback.id, "aktywny");

    const selected = selectProvider();
    expect(selected.name).toBe("Zapasowy");
  });
});
