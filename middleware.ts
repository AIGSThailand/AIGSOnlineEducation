import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "@/i18n/routing";
import { stripLocalePrefix } from "@/i18n/path";
import { updateSession } from "@/lib/supabase/middleware";

const handleI18nRouting = createMiddleware(routing);

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const code = request.nextUrl.searchParams.get("code")?.trim();

  // Keep API routes and the mobile OAuth bridge outside locale routing.
  if (pathname.startsWith("/api") || pathname.startsWith("/auth/mobile")) {
    return updateSession(request);
  }

  // Supabase may fall back to Site URL (`/?code=…`) when redirect allow-list is wrong.
  // Forward PKCE codes into the auth callback so password reset / email confirm still work.
  const { pathnameWithoutLocale } = stripLocalePrefix(pathname);
  if (
    code &&
    (pathnameWithoutLocale === "/" || pathnameWithoutLocale === "/reset-password")
  ) {
    const url = request.nextUrl.clone();
    url.pathname = "/api/auth/callback";
    url.search = "";
    url.searchParams.set("code", code);
    url.searchParams.set(
      "next",
      request.nextUrl.searchParams.get("next") || "/reset-password"
    );
    return NextResponse.redirect(url);
  }

  const response = handleI18nRouting(request);
  return updateSession(request, response);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public assets / images (*.svg, *.png, *.jpg, etc.)
     * - api/stripe/webhook (handled independently with raw body)
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$|api/stripe/webhook).*)",
  ],
};
