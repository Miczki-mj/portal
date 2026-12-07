// Uwaga: brak importu "server-only" — ten moduł jest używany także przez
// worker (zwykły proces Node, poza bundlerem Next.js), gdzie "server-only"
// zawsze rzuca błąd przy imporcie.
import { Dpapi, isPlatformSupported } from "@primno/dpapi";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { env } from "@/src/config/env";

/**
 * Klucze API dostawców AI są szyfrowane za pomocą Windows DPAPI (powiązane
 * z profilem użytkownika Windows) i zapisywane na dysku poza repozytorium.
 * Baza danych przechowuje tylko `credentialRef` — nazwę pliku, nigdy klucz.
 * DPAPI nie wymaga odrębnego klucza szyfrującego zapisanego obok danych.
 */

const CREDENTIALS_DIR = path.resolve(process.cwd(), env.DATABASE_PATH, "..", "credentials");

export class CredentialDecryptionError extends Error {
  constructor(credentialRef: string, cause?: unknown) {
    super(
      `Nie można odszyfrować klucza API (${credentialRef}). Najczęstsza przyczyna: ` +
        `zmiana profilu użytkownika Windows lub przeniesienie instalacji na inny komputer. ` +
        `Dodaj klucz ponownie w panelu administratora.`
    );
    this.name = "CredentialDecryptionError";
    this.cause = cause;
  }
}

function assertPlatformSupported(): void {
  if (!isPlatformSupported) {
    throw new Error(
      "Szyfrowanie kluczy API wymaga systemu Windows (DPAPI). Platforma nieobsługiwana."
    );
  }
}

function credentialPath(credentialRef: string): string {
  return path.join(CREDENTIALS_DIR, `${credentialRef}.bin`);
}

/**
 * Szyfruje i zapisuje klucz na dysku, zwraca nowy `credentialRef` do zapisania
 * w kolumnie `providers.credentialRef`.
 */
export function storeProviderKey(rawKey: string): string {
  assertPlatformSupported();
  fs.mkdirSync(CREDENTIALS_DIR, { recursive: true });

  const credentialRef = randomUUID();
  const plainBytes = new Uint8Array(Buffer.from(rawKey, "utf-8"));
  const encrypted = Dpapi.protectData(plainBytes, null, "CurrentUser");

  fs.writeFileSync(credentialPath(credentialRef), Buffer.from(encrypted));
  return credentialRef;
}

export function decryptProviderKey(credentialRef: string): string {
  assertPlatformSupported();
  const filePath = credentialPath(credentialRef);

  if (!fs.existsSync(filePath)) {
    throw new CredentialDecryptionError(credentialRef);
  }

  const encrypted = new Uint8Array(fs.readFileSync(filePath));

  try {
    const decrypted = Dpapi.unprotectData(encrypted, null, "CurrentUser");
    return Buffer.from(decrypted).toString("utf-8");
  } catch (cause) {
    throw new CredentialDecryptionError(credentialRef, cause);
  }
}

export function deleteProviderKey(credentialRef: string): void {
  const filePath = credentialPath(credentialRef);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }
}

/** Maskuje klucz do bezpiecznego wyświetlenia w CMS, np. "sk-...ab12". */
export function maskKey(rawKey: string): string {
  if (rawKey.length <= 8) return "••••";
  return `${rawKey.slice(0, 3)}...${rawKey.slice(-4)}`;
}
