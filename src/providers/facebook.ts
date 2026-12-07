/**
 * Klient oficjalnego Graph API Facebooka (prompt.md pkt 13 — "Nie wolno
 * automatyzować logowania do interfejsu Facebooka ani obchodzić ograniczeń
 * API"). Wyłącznie HTTPS do `graph.facebook.com` z tokenem podanym ręcznie
 * przez administratora — zero scrapowania, zero logowania do UI.
 */

const GRAPH_API_BASE = "https://graph.facebook.com/v21.0";

export class FacebookApiError extends Error {}

export interface PublishToFacebookInput {
  pageId: string;
  accessToken: string;
  message: string;
}

export async function publishPostToFacebookPage(input: PublishToFacebookInput): Promise<{ postId: string }> {
  const url = `${GRAPH_API_BASE}/${encodeURIComponent(input.pageId)}/feed`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ message: input.message, access_token: input.accessToken }).toString(),
  });

  const body = await response.json().catch(() => null);

  if (!response.ok || !body?.id) {
    const errorMessage = body?.error?.message ?? `Graph API zwróciło status ${response.status}`;
    throw new FacebookApiError(errorMessage);
  }

  return { postId: body.id };
}
