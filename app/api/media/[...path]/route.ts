import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { MEDIA_DIR } from "@/src/modules/media/storage";

const CONTENT_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
};

/**
 * Pliki mediów leżą na dysku poza `public/` (zgodnie z pkt 17 — pliki na
 * dysku, metadane w bazie), więc potrzebują własnej trasy serwującej.
 * Zabezpieczenie przed path traversal: segmenty normalizowane i
 * wymagane, by rozwiązana ścieżka pozostała wewnątrz `MEDIA_DIR`.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path: segments } = await params;

  const relPath = segments.join("/");
  const resolved = path.resolve(MEDIA_DIR, relPath);

  if (!resolved.startsWith(MEDIA_DIR + path.sep) && resolved !== MEDIA_DIR) {
    return NextResponse.json({ error: "Nieprawidłowa ścieżka." }, { status: 400 });
  }

  if (!fs.existsSync(resolved) || !fs.statSync(resolved).isFile()) {
    return NextResponse.json({ error: "Nie znaleziono pliku." }, { status: 404 });
  }

  const extension = path.extname(resolved).toLowerCase();
  const contentType = CONTENT_TYPES[extension] ?? "application/octet-stream";
  const buffer = fs.readFileSync(resolved);

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "private, max-age=86400",
    },
  });
}
