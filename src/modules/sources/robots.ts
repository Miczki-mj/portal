import { safeFetch } from "@/src/providers/http/safeFetch";

interface RobotsRules {
  disallow: string[];
  allow: string[];
}

const robotsCache = new Map<string, { rules: RobotsRules; fetchedAt: number }>();
const ROBOTS_CACHE_TTL_MS = 60 * 60 * 1000; // 1 godzina

export function parseRobotsTxt(text: string): RobotsRules {
  const disallow: string[] = [];
  const allow: string[] = [];
  let appliesToUs = false;

  for (const rawLine of text.split("\n")) {
    const line = rawLine.split("#")[0].trim();
    if (!line) continue;

    const [rawKey, ...rest] = line.split(":");
    const key = rawKey.trim().toLowerCase();
    const value = rest.join(":").trim();

    if (key === "user-agent") {
      appliesToUs = value === "*";
    } else if (appliesToUs && key === "disallow" && value) {
      disallow.push(value);
    } else if (appliesToUs && key === "allow" && value) {
      allow.push(value);
    }
  }

  return { disallow, allow };
}

async function getRobotsRules(origin: string): Promise<RobotsRules> {
  const cached = robotsCache.get(origin);
  if (cached && Date.now() - cached.fetchedAt < ROBOTS_CACHE_TTL_MS) {
    return cached.rules;
  }

  try {
    const result = await safeFetch(`${origin}/robots.txt`);
    const rules = result.status === 200 ? parseRobotsTxt(result.text) : { disallow: [], allow: [] };
    robotsCache.set(origin, { rules, fetchedAt: Date.now() });
    return rules;
  } catch {
    const rules: RobotsRules = { disallow: [], allow: [] };
    robotsCache.set(origin, { rules, fetchedAt: Date.now() });
    return rules;
  }
}

export async function isFetchAllowedByRobots(url: string): Promise<boolean> {
  const parsed = new URL(url);
  const rules = await getRobotsRules(parsed.origin);

  const matchingAllow = rules.allow.find((prefix) => parsed.pathname.startsWith(prefix));
  const matchingDisallow = rules.disallow.find((prefix) => parsed.pathname.startsWith(prefix));

  if (!matchingDisallow) return true;
  if (matchingAllow && matchingAllow.length >= matchingDisallow.length) return true;
  return false;
}

export function clearRobotsCache(): void {
  robotsCache.clear();
}
