import { sql } from "drizzle-orm";
import { db } from "@/src/database/client";
import { appSettings } from "@/src/database/schema";

export function setSetting(key: string, value: string) {
  db.insert(appSettings)
    .values({ key, value })
    .onConflictDoUpdate({ target: appSettings.key, set: { value, updatedAt: sql`(current_timestamp)` } })
    .run();
}
