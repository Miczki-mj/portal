import sanitizeHtml from "sanitize-html";

/**
 * Czyści treść artykułu przed zapisem (prompt.md pkt 18 — ochrona przed
 * XSS). Allowlist ograniczona do tagów faktycznie używanych przez edytor
 * (Tiptap StarterKit) i treści generowanej przez AI — bez `<script>`,
 * atrybutów `on*` czy `javascript:` w linkach.
 */
export function sanitizeArticleHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [
      "h1", "h2", "h3", "p", "br", "strong", "em", "s", "u",
      "ul", "ol", "li", "blockquote", "a", "img", "code", "pre", "hr",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
      img: ["src", "alt", "width", "height"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", { rel: "noopener noreferrer" }),
    },
  });
}
