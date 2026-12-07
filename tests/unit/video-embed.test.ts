import { describe, it, expect } from "vitest";
import { getVideoEmbedSrc } from "@/src/modules/media/videoEmbed";

describe("getVideoEmbedSrc", () => {
  it("konwertuje link youtube.com/watch", () => {
    expect(getVideoEmbedSrc("https://www.youtube.com/watch?v=abc123")).toBe(
      "https://www.youtube-nocookie.com/embed/abc123"
    );
  });

  it("konwertuje link youtu.be", () => {
    expect(getVideoEmbedSrc("https://youtu.be/abc123")).toBe("https://www.youtube-nocookie.com/embed/abc123");
  });

  it("konwertuje link vimeo.com", () => {
    expect(getVideoEmbedSrc("https://vimeo.com/12345")).toBe("https://player.vimeo.com/video/12345");
  });

  it("zwraca null dla niepoprawnego URL", () => {
    expect(getVideoEmbedSrc("nie-jest-to-url")).toBeNull();
  });

  it("zwraca null dla youtube bez parametru v", () => {
    expect(getVideoEmbedSrc("https://www.youtube.com/")).toBeNull();
  });
});
