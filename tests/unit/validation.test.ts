import { describe, it, expect } from "vitest";
import { loginSchema } from "@/src/shared/validation/auth";

describe("loginSchema", () => {
  it("akceptuje poprawne dane logowania", () => {
    const result = loginSchema.safeParse({ login: "admin", password: "tajnehaslo" });
    expect(result.success).toBe(true);
  });

  it("odrzuca pusty login", () => {
    const result = loginSchema.safeParse({ login: "", password: "tajnehaslo" });
    expect(result.success).toBe(false);
  });

  it("odrzuca puste haslo", () => {
    const result = loginSchema.safeParse({ login: "admin", password: "" });
    expect(result.success).toBe(false);
  });
});
