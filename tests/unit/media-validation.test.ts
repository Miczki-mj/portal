import { describe, it, expect } from "vitest";
import { mediaUploadSchema, videoEmbedUrlSchema } from "@/src/shared/validation/media";

describe("mediaUploadSchema", () => {
  const base = {
    source: "Urząd Miasta",
    author: "Jan Kowalski",
    licenseBasis: "zdjecie_urzedowe" as const,
    acquiredAt: "2026-01-01",
    altText: "Zdjęcie ratusza w Bielsku-Białej",
  };

  it("przyjmuje kompletne metadane", () => {
    const result = mediaUploadSchema.safeParse(base);
    expect(result.success).toBe(true);
  });

  it("odrzuca brak źródła", () => {
    const result = mediaUploadSchema.safeParse({ ...base, source: "" });
    expect(result.success).toBe(false);
  });

  it("odrzuca brak autora", () => {
    const result = mediaUploadSchema.safeParse({ ...base, author: "" });
    expect(result.success).toBe(false);
  });

  it("odrzuca brak opisu alternatywnego", () => {
    const result = mediaUploadSchema.safeParse({ ...base, altText: "" });
    expect(result.success).toBe(false);
  });

  it("odrzuca nieprawidłową podstawę licencji", () => {
    const result = mediaUploadSchema.safeParse({ ...base, licenseBasis: "cokolwiek" });
    expect(result.success).toBe(false);
  });
});

describe("videoEmbedUrlSchema", () => {
  it("przyjmuje pusty link (brak wideo)", () => {
    expect(videoEmbedUrlSchema.safeParse("").success).toBe(true);
  });

  it("przyjmuje link do YouTube", () => {
    expect(videoEmbedUrlSchema.safeParse("https://www.youtube.com/watch?v=abc123").success).toBe(true);
  });

  it("przyjmuje link do Vimeo", () => {
    expect(videoEmbedUrlSchema.safeParse("https://player.vimeo.com/video/12345").success).toBe(true);
  });

  it("odrzuca link do niedozwolonej domeny", () => {
    expect(videoEmbedUrlSchema.safeParse("https://evil-video-host.example.com/x").success).toBe(false);
  });

  it("odrzuca niepoprawny URL", () => {
    expect(videoEmbedUrlSchema.safeParse("nie-jest-to-url").success).toBe(false);
  });
});
