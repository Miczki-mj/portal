import { describe, it, expect } from "vitest";
import { articleInputSchema, slugify } from "@/src/shared/validation/article";

describe("slugify", () => {
  it("usuwa polskie znaki diakrytyczne i zamienia spacje na myslniki", () => {
    expect(slugify("Wypadek na ulicy Żywieckiej")).toBe("wypadek-na-ulicy-zywieckiej");
  });

  it("usuwa znaki niedozwolone", () => {
    expect(slugify("Co się stało?! Sprawdzamy...")).toBe("co-sie-stalo-sprawdzamy");
  });
});

describe("articleInputSchema", () => {
  const base = {
    title: "Testowy tytul artykulu",
    lead: "To jest wystarczajaco dlugi lead artykulu testowego.",
    content: "Pelna trzesc artykulu testowego, dluzsza niz dwadziescia znakow.",
    slug: "testowy-tytul-artykulu",
    status: "nowe" as const,
    authorLabel: "Redakcja Projekt BB" as const,
  };

  it("akceptuje poprawne dane minimalne", () => {
    const result = articleInputSchema.safeParse(base);
    expect(result.success).toBe(true);
  });

  it("odrzuca nieprawidlowy slug (wielkie litery, spacje)", () => {
    const result = articleInputSchema.safeParse({ ...base, slug: "Zly Slug Z Wielkimi" });
    expect(result.success).toBe(false);
  });

  it("odrzuca zbyt krotki tytul", () => {
    const result = articleInputSchema.safeParse({ ...base, title: "AB" });
    expect(result.success).toBe(false);
  });

  it("odrzuca nieprawidlowa wartosc statusu", () => {
    const result = articleInputSchema.safeParse({ ...base, status: "nieznany_status" });
    expect(result.success).toBe(false);
  });
});
