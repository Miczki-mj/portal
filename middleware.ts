import { NextResponse, type NextRequest } from "next/server";

const ANALYTICS_SESSION_COOKIE = "bb_session_id";
const ANALYTICS_SESSION_MAX_AGE_SECONDS = 30 * 60; // 30 minut — zgodnie z "przybliżonym" charakterem sesji (prompt.md pkt 19)

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/admin") && pathname !== "/admin/login") {
    const hasSessionCookie = request.cookies.has("bb_session");
    if (!hasSessionCookie) {
      return NextResponse.redirect(new URL("/admin/login", request.url));
    }
  }

  const response = NextResponse.next();

  // Anonimowy, krótkotrwały identyfikator do przybliżonego liczenia sesji w
  // lokalnej analityce (prompt.md pkt 19) — nigdy wiązany z kontem czytelnika.
  if (!pathname.startsWith("/admin") && !pathname.startsWith("/api") && !request.cookies.has(ANALYTICS_SESSION_COOKIE)) {
    response.cookies.set(ANALYTICS_SESSION_COOKIE, crypto.randomUUID(), {
      httpOnly: true,
      sameSite: "lax",
      maxAge: ANALYTICS_SESSION_MAX_AGE_SECONDS,
      path: "/",
    });
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
