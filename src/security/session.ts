import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getIronSession, type IronSession } from "iron-session";
import { env } from "@/src/config/env";

export interface SessionData {
  userId?: number;
  login?: string;
  lastActivityAt?: number;
}

const sessionOptions = {
  password: env.SESSION_SECRET,
  cookieName: "bb_session",
  cookieOptions: {
    secure: env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
  },
};

export async function getSession(): Promise<IronSession<SessionData>> {
  const cookieStore = await cookies();
  return getIronSession<SessionData>(cookieStore, sessionOptions);
}

export function isSessionExpired(session: SessionData): boolean {
  if (!session.lastActivityAt) return true;
  const idleMs = env.SESSION_IDLE_TIMEOUT_MINUTES * 60 * 1000;
  return Date.now() - session.lastActivityAt > idleMs;
}

export async function touchSession(session: IronSession<SessionData>): Promise<void> {
  session.lastActivityAt = Date.now();
  try {
    await session.save();
  } catch (err) {
    // requireSession() jest wywoływane też z layoutów (Server Components),
    // gdzie Next.js zabrania zapisu ciasteczek poza Server Action/Route
    // Handler. Odświeżenie licznika bezczynności jest wtedy pomijane —
    // nastąpi przy najbliższym wywołaniu z akcji serwerowej.
    if (!(err instanceof Error) || !err.message.includes("Cookies can only be modified")) {
      throw err;
    }
  }
}

export async function requireSession(): Promise<IronSession<SessionData> & { userId: number }> {
  const session = await getSession();
  if (!session.userId || isSessionExpired(session)) {
    session.destroy();
    redirect("/admin/login");
  }
  await touchSession(session);
  return session as IronSession<SessionData> & { userId: number };
}
