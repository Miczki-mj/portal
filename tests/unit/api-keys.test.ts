import { describe, it, expect, afterEach, beforeAll } from "vitest";

const refs: string[] = [];

describe("szyfrowanie kluczy API (DPAPI)", () => {
  beforeAll(() => {
    process.env.SESSION_SECRET ??= "testowytajnyciagminimum32znakidlugi";
    process.env.DATABASE_PATH ??= "./data/database/test-api-keys.sqlite";
  });

  afterEach(async () => {
    const { deleteProviderKey } = await import("@/src/security/apiKeys");
    for (const ref of refs.splice(0)) deleteProviderKey(ref);
  });

  it("odszyfrowuje klucz identyczny z zapisanym (round-trip)", async () => {
    const { storeProviderKey, decryptProviderKey } = await import("@/src/security/apiKeys");

    const ref = storeProviderKey("sk-test-tajnyklucz12345");
    refs.push(ref);

    expect(decryptProviderKey(ref)).toBe("sk-test-tajnyklucz12345");
  });

  it("zgłasza czytelny błąd przy nieznanej referencji (np. po przeniesieniu instalacji)", async () => {
    const { decryptProviderKey, CredentialDecryptionError } = await import("@/src/security/apiKeys");

    expect(() => decryptProviderKey("nieistniejacy-ref")).toThrow(CredentialDecryptionError);
  });

  it("maskuje klucz do bezpiecznego wyświetlenia", async () => {
    const { maskKey } = await import("@/src/security/apiKeys");
    expect(maskKey("sk-abcdefgh12ab12")).toBe("sk-...ab12");
    expect(maskKey("short")).toBe("••••");
  });
});
