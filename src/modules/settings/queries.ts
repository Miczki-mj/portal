import { eq } from "drizzle-orm";
import { db } from "@/src/database/client";
import { appSettings } from "@/src/database/schema";

export function getSetting(key: string): string | null {
  const row = db.select().from(appSettings).where(eq(appSettings.key, key)).get();
  return row?.value ?? null;
}

export function getBooleanSetting(key: string, defaultValue = false): boolean {
  const value = getSetting(key);
  if (value === null) return defaultValue;
  return value === "true";
}
