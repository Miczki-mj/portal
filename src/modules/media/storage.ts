import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import sharp, { type Metadata } from "sharp";

const MEDIA_DIR = path.resolve(process.cwd(), "data", "media");
const MAX_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB — ograniczenie dla maszyny z 8 GB RAM

export class UploadTooLargeError extends Error {
  constructor() {
    super("Plik jest zbyt duży (limit 15 MB).");
    this.name = "UploadTooLargeError";
  }
}

export class UnsupportedImageError extends Error {
  constructor() {
    super("Nieobsługiwany lub uszkodzony format obrazu.");
    this.name = "UnsupportedImageError";
  }
}

export interface SavedImagePaths {
  filename: string;
  originalPath: string;
  webpPaths: { thumbnail: string; medium: string; full: string };
  width: number;
  height: number;
  fileSizeBytes: number;
}

/**
 * Zapisuje oryginał (bez ponownego kodowania — "Zachowanie oryginału") i
 * trzy rozmiary WebP (miniatura/średni/pełny — "Optymalizacja"). Zwraca
 * ścieżki względne wobec `data/media/`, zapisywane w bazie jako metadane
 * (plik fizyczny nigdy nie trafia do bazy — pkt 17 specyfikacji).
 */
export async function saveUploadedImage(buffer: Buffer, originalFilename: string): Promise<SavedImagePaths> {
  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new UploadTooLargeError();
  }

  let metadata: Metadata;
  try {
    metadata = await sharp(buffer).metadata();
  } catch {
    throw new UnsupportedImageError();
  }

  if (!metadata.width || !metadata.height) {
    throw new UnsupportedImageError();
  }

  const id = randomUUID();
  const extension = path.extname(originalFilename).toLowerCase() || ".jpg";
  const dir = path.join(MEDIA_DIR, id);
  fs.mkdirSync(dir, { recursive: true });

  const originalRelPath = path.join(id, `original${extension}`);
  fs.writeFileSync(path.join(MEDIA_DIR, originalRelPath), buffer);

  const sizes: Array<{ key: keyof SavedImagePaths["webpPaths"]; width: number }> = [
    { key: "thumbnail", width: 320 },
    { key: "medium", width: 800 },
    { key: "full", width: 1920 },
  ];

  const webpPaths = {} as SavedImagePaths["webpPaths"];

  for (const size of sizes) {
    const targetWidth = Math.min(size.width, metadata.width);
    const relPath = path.join(id, `${size.key}.webp`);
    await sharp(buffer)
      .resize({ width: targetWidth, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toFile(path.join(MEDIA_DIR, relPath));
    webpPaths[size.key] = relPath.replace(/\\/g, "/");
  }

  return {
    filename: originalFilename,
    originalPath: originalRelPath.replace(/\\/g, "/"),
    webpPaths,
    width: metadata.width,
    height: metadata.height,
    fileSizeBytes: buffer.byteLength,
  };
}

export function deleteStoredImage(originalPath: string): void {
  const dir = path.dirname(path.join(MEDIA_DIR, originalPath));
  if (fs.existsSync(dir)) {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

export function mediaPublicUrl(relPath: string): string {
  return `/api/media/${relPath}`;
}

export { MEDIA_DIR };
