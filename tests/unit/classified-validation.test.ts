import { describe, it, expect } from "vitest";
import { classifiedInputSchema } from "@/src/shared/validation/classified";

describe("classifiedInputSchema", () => {
  const base = {
    title: "Sprzedam rower",
    content: "Rower w dobrym stanie, mało używany.",
    category: "sprzedam" as const,
    contactInfo: "tel. 600 000 000",
  };

  it("przyjmuje poprawne ogłoszenie", () => {
    expect(classifiedInputSchema.safeParse(base).success).toBe(true);
  });

  it("odrzuca treść z więcej niż jednym linkiem (ochrona przed spamem)", () => {
    const result = classifiedInputSchema.safeParse({
      ...base,
      content: "Zobacz https://a.example.com i https://b.example.com",
    });
    expect(result.success).toBe(false);
  });

  it("przyjmuje treść z jednym linkiem", () => {
    const result = classifiedInputSchema.safeParse({
      ...base,
      content: "Więcej zdjęć na https://a.example.com",
    });
    expect(result.success).toBe(true);
  });

  it("odrzuca nieprawidłową kategorię", () => {
    expect(classifiedInputSchema.safeParse({ ...base, category: "cokolwiek" }).success).toBe(false);
  });
});
