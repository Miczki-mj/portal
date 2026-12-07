import Parser from "rss-parser";
import { safeFetch } from "@/src/providers/http/safeFetch";
import { isFetchAllowedByRobots } from "../robots";
import type { FetchedItem } from "./types";

const parser = new Parser();

export async function parseRssXml(xml: string): Promise<FetchedItem[]> {
  const feed = await parser.parseString(xml);

  return (feed.items ?? []).map((item, index) => ({
    externalId: item.guid || item.link || `${feed.title ?? "feed"}-${index}`,
    title: item.title?.trim() || "(bez tytulu)",
    link: item.link ?? null,
    summary: item.contentSnippet?.trim() || item.content?.trim() || null,
    publishedAt: item.isoDate ?? null,
  }));
}

export async function fetchRssSource(url: string): Promise<FetchedItem[]> {
  const allowed = await isFetchAllowedByRobots(url);
  if (!allowed) {
    throw new Error(`Pobieranie zablokowane przez robots.txt: ${url}`);
  }

  const result = await safeFetch(url);
  if (result.status !== 200) {
    throw new Error(`Zrodlo RSS odpowiedzialo statusem ${result.status}`);
  }

  return parseRssXml(result.text);
}
