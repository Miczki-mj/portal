import { db } from "@/src/database/client";
import { auditLogs } from "@/src/database/schema";

/**
 * Rejestr operacji administratora (prompt.md pkt 18) — osobny od logowania
 * z `auth.ts`, wspólny punkt wejścia dla akcji CMS.
 */
export function logAdminAction(userId: number, action: string, details: string | null = null): void {
  db.insert(auditLogs).values({ userId, action, details }).run();
}
