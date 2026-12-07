import { createHash } from "node:crypto";

export function hashContent(parts: Array<string | null | undefined>): string {
  const normalized = parts.map((p) => (p ?? "").trim()).join("|");
  return createHash("sha256").update(normalized).digest("hex");
}
