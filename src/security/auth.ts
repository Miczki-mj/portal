import { eq, sql } from "drizzle-orm";
import { db } from "@/src/database/client";
import { users, auditLogs } from "@/src/database/schema";
import { verifyPassword } from "./password";

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MINUTES = 15;

export type LoginResult =
  | { success: true; userId: number; login: string }
  | { success: false; reason: "invalid_credentials" | "account_locked" };

export async function attemptLogin(login: string, password: string): Promise<LoginResult> {
  const user = db.select().from(users).where(eq(users.login, login)).get();

  if (!user) {
    await logAudit(null, "login_failed", `login=${login}`);
    return { success: false, reason: "invalid_credentials" };
  }

  if (user.lockedUntil && new Date(user.lockedUntil).getTime() > Date.now()) {
    await logAudit(user.id, "login_blocked_locked", null);
    return { success: false, reason: "account_locked" };
  }

  const valid = await verifyPassword(user.passwordHash, password);

  if (!valid) {
    const failedAttempts = user.failedLoginAttempts + 1;
    const shouldLock = failedAttempts >= MAX_FAILED_ATTEMPTS;
    db.update(users)
      .set({
        failedLoginAttempts: failedAttempts,
        lockedUntil: shouldLock
          ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000).toISOString()
          : user.lockedUntil,
      })
      .where(eq(users.id, user.id))
      .run();
    await logAudit(user.id, "login_failed", null);
    return { success: false, reason: "invalid_credentials" };
  }

  db.update(users)
    .set({
      failedLoginAttempts: 0,
      lockedUntil: null,
      lastLoginAt: sql`(current_timestamp)`,
    })
    .where(eq(users.id, user.id))
    .run();

  await logAudit(user.id, "login_success", null);
  return { success: true, userId: user.id, login: user.login };
}

async function logAudit(userId: number | null, action: string, details: string | null) {
  db.insert(auditLogs).values({ userId, action, details }).run();
}
