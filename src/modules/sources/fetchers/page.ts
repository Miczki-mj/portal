import { safeFetch } from "@/src/providers/http/safeFetch";
import { isFetchAllowedByRobots } from "../robots";
import type { FetchedItem } from "./types";

const MAX_SUMMARY_LENGTH = 2000;

export function extractPageItem(html: string, url: string): FetchedItem {
  const titleMatch = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  const title = titleMatch?.[1]?.trim() || url;

  const bodyMatch = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  const bodyHtml = bodyMatch?.[1] ?? html;
  const textOnly = bodyHtml
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  return {
    externalId: "page",
    title,
    link: url,
    summary: textOnly.slice(0, MAX_SUMMARY_LENGTH),
    publishedAt: null,
  };
}

export async function fetchPageSource(url: string): Promise<FetchedItem[]> {
  const allowed = await isFetchAllowedByRobots(url);
  if (!allowed) {
    throw new Error(`Pobieranie zablokowane przez robots.txt: ${url}`);
  }

  const result = await safeFetch(url);
  if (result.status !== 200) {
    throw new Error(`Strona odpowiedziala statusem ${result.status}`);
  }

  return [extractPageItem(result.text, url)];
}
