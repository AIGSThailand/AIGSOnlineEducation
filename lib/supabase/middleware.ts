import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getClientEnv } from "@/lib/env/client";
import { stripLocalePrefix, withLocalePrefix } from "@/i18n/path";
import type { Database, UserRole } from "@/types/database.types";

function copyCookies(from: NextResponse, to: NextResponse) {
  from.cookies.getAll().forEach((cookie) => {
    to.cookies.set(cookie.name, cookie.value);
  });
}

/**
 * Middleware session handler: refreshes expired Supabase session cookies
 * and performs role-aware protected route enforcement (locale-aware).
 */
export async function updateSession(
  request: NextRequest,
  baseResponse?: NextResponse
) {
  let supabaseResponse =
    baseResponse ??
    NextResponse.next({
      request,
    });

  let supabaseUrl: string | undefined;
  let supabaseKey: string | undefined;

  try {
    const env = getClientEnv();
    supabaseUrl = env.NEXT_PUBLIC_SUPABASE_URL;
    supabaseKey = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  } catch {
    supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  }

  if (!supabaseUrl || !supabaseKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient<Database>(supabaseUrl, supabaseKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options as CookieOptions)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const rawPathname = request.nextUrl.pathname;
  const { locale, pathnameWithoutLocale: pathname } = stripLocalePrefix(rawPathname);

  const isProtectedRoute =
    pathname.startsWith("/admin") ||
    pathname.startsWith("/instructor") ||
    pathname.startsWith("/student");

  if (isProtectedRoute && !user) {
    const url = request.nextUrl.clone();
    url.pathname = withLocalePrefix("/login", locale);
    url.searchParams.set("redirect", pathname);
    const redirectResponse = NextResponse.redirect(url);
    copyCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  if (user && isProtectedRoute) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single<{ role: UserRole }>();

    const role = profile?.role || "student";

    if (pathname.startsWith("/admin") && role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = withLocalePrefix(
        role === "instructor" ? "/instructor/dashboard" : "/student/dashboard",
        locale
      );
      const redirectResponse = NextResponse.redirect(url);
      copyCookies(supabaseResponse, redirectResponse);
      return redirectResponse;
    }

    if (pathname.startsWith("/instructor") && role !== "instructor" && role !== "admin") {
      const url = request.nextUrl.clone();
      url.pathname = withLocalePrefix("/student/dashboard", locale);
      const redirectResponse = NextResponse.redirect(url);
      copyCookies(supabaseResponse, redirectResponse);
      return redirectResponse;
    }
  }

  const isAuthRoute =
    pathname === "/login" || pathname === "/register" || pathname === "/forgot-password";

  if (isAuthRoute && user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single<{ role: UserRole }>();

    const role = profile?.role || "student";
    const redirectUrl = request.nextUrl.clone();

    if (role === "admin") {
      redirectUrl.pathname = withLocalePrefix("/admin/dashboard", locale);
    } else if (role === "instructor") {
      redirectUrl.pathname = withLocalePrefix("/instructor/dashboard", locale);
    } else {
      redirectUrl.pathname = withLocalePrefix("/student/dashboard", locale);
    }

    const redirectResponse = NextResponse.redirect(redirectUrl);
    copyCookies(supabaseResponse, redirectResponse);
    return redirectResponse;
  }

  return supabaseResponse;
}
