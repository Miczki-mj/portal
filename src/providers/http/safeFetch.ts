import dns from "node:dns/promises";
import net from "node:net";

const MAX_RESPONSE_BYTES = 5 * 1024 * 1024; // 5 MB - lekki limit dla 8 GB RAM
const FETCH_TIMEOUT_MS = 15_000;
const USER_AGENT = "ProjektBB-Monitor/1.0 (lokalny system informacyjny; kontakt: administrator)";

export class SafeFetchError extends Error {}

export function isPrivateOrLoopbackIp(ip: string): boolean {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split(".").map(Number);
    if (a === 127) return true; // loopback
    if (a === 10) return true; // private
    if (a === 172 && b >= 16 && b <= 31) return true; // private
    if (a === 192 && b === 168) return true; // private
    if (a === 169 && b === 254) return true; // link-local
    if (a === 0) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const normalized = ip.toLowerCase();
    return normalized === "::1" || normalized.startsWith("fe80:") || normalized.startsWith("fc") || normalized.startsWith("fd");
  }
  return false;
}

async function assertPublicHost(hostname: string): Promise<void> {
  const records = await dns.lookup(hostname, { all: true }).catch(() => []);
  if (records.length === 0) {
    throw new SafeFetchError(`Nie mozna rozwiazac nazwy hosta: ${hostname}`);
  }
  for (const record of records) {
    if (isPrivateOrLoopbackIp(record.address)) {
      throw new SafeFetchError(
        `Adres hosta ${hostname} wskazuje na siec prywatna/lokalna — zablokowano (ochrona SSRF).`
      );
    }
  }
}

export interface SafeFetchResult {
  status: number;
  text: string;
  finalUrl: string;
}

/**
 * Pobiera zawartosc URL z podstawowa ochrona przed SSRF (blokada adresow
 * prywatnych/loopback), limitem czasu i limitem rozmiaru odpowiedzi.
 *
 * Znane ograniczenie: przekierowania (redirect) nie są ponownie
 * weryfikowane pod wzgledem SSRF po kazdym skoku — do rewizji w Etapie X
 * (przeglad bezpieczenstwa).
 */
export async function safeFetch(url: string): Promise<SafeFetchResult> {
  const parsed = new URL(url);
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new SafeFetchError(`Niedozwolony protokol: ${parsed.protocol}`);
  }

  await assertPublicHost(parsed.hostname);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const response = await fetch(parsed.toString(), {
      signal: controller.signal,
      redirect: "follow",
      headers: { "User-Agent": USER_AGENT },
    });

    const contentLength = response.headers.get("content-length");
    if (contentLength && Number(contentLength) > MAX_RESPONSE_BYTES) {
      throw new SafeFetchError("Odpowiedz przekracza dozwolony rozmiar.");
    }

    const reader = response.body?.getReader();
    if (!reader) {
      const text = await response.text();
      return { status: response.status, text, finalUrl: response.url };
    }

    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > MAX_RESPONSE_BYTES) {
        throw new SafeFetchError("Odpowiedz przekracza dozwolony rozmiar.");
      }
      chunks.push(value);
    }
    const text = Buffer.concat(chunks.map((c) => Buffer.from(c))).toString("utf-8");
    return { status: response.status, text, finalUrl: response.url };
  } finally {
    clearTimeout(timeout);
  }
}
