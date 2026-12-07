import { describe, it, expect } from "vitest";
import { sanitizeArticleHtml } from "@/src/shared/sanitizeArticleHtml";

describe("sanitizeArticleHtml", () => {
  it("usuwa tagi <script>", () => {
    const result = sanitizeArticleHtml('<p>Tekst</p><script>alert(1)</script>');
    expect(result).not.toContain("<script>");
    expect(result).toContain("Tekst");
  });

  it("usuwa atrybuty on* (np. onerror)", () => {
    const result = sanitizeArticleHtml('<img src="x.jpg" onerror="alert(1)">');
    expect(result).not.toContain("onerror");
  });

  it("usuwa linki ze schematem javascript:", () => {
    const result = sanitizeArticleHtml('<a href="javascript:alert(1)">klik</a>');
    expect(result).not.toContain("javascript:");
  });

  it("zachowuje dozwolone formatowanie", () => {
    const result = sanitizeArticleHtml("<h2>Nagłówek</h2><p><strong>Pogrubienie</strong> i <em>kursywa</em>.</p>");
    expect(result).toContain("<h2>Nagłówek</h2>");
    expect(result).toContain("<strong>Pogrubienie</strong>");
  });

  it("dodaje rel=noopener noreferrer do linków", () => {
    const result = sanitizeArticleHtml('<a href="https://example.com">link</a>');
    expect(result).toContain('rel="noopener noreferrer"');
  });
});
