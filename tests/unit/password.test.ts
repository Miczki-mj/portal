import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword } from "@/src/security/password";

describe("hashPassword / verifyPassword", () => {
  it("haszuje haslo i poprawnie je weryfikuje", async () => {
    const hash = await hashPassword("BardzoTajneHaslo123");
    expect(hash).not.toEqual("BardzoTajneHaslo123");
    expect(await verifyPassword(hash, "BardzoTajneHaslo123")).toBe(true);
  });

  it("odrzuca niepoprawne haslo", async () => {
    const hash = await hashPassword("BardzoTajneHaslo123");
    expect(await verifyPassword(hash, "ZleHaslo")).toBe(false);
  });

  it("nie wyrzuca wyjatku dla uszkodzonego hasha", async () => {
    await expect(verifyPassword("nie-jest-to-hash-argon2", "cokolwiek")).resolves.toBe(false);
  });
});
