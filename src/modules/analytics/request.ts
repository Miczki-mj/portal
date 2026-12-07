import "server-only";
import { cookies, headers } from "next/headers";

const ANALYTICS_SESSION_COOKIE = "bb_session_id";

/** Czyta anonimowy identyfikator sesji ustawiany przez middleware (nigdy go tu nie tworzy). */
export async function getAnalyticsSessionId(): Promise<string> {
  const cookieStore = await cookies();
  return cookieStore.get(ANALYTICS_SESSION_COOKIE)?.value ?? "nieznana";
}

/** Tylko domena źródła ruchu — nigdy pełny URL z parametrami (ochrona prywatności). */
export async function getTrafficSourceDomain(): Promise<string> {
  const headerStore = await headers();
  const referer = headerStore.get("referer");
  if (!referer) return "bezpośrednie";

  try {
    const url = new URL(referer);
    if (url.hostname === headerStore.get("host")) return "wewnętrzne";
    return url.hostname;
  } catch {
    return "nieznane";
  }
}
