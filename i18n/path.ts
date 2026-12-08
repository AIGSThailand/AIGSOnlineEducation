import { routing, type AppLocale, isAppLocale } from "./routing";

/**
 * Strip an optional locale prefix from a pathname.
 * `/th/student/courses` → `{ locale: "th", pathnameWithoutLocale: "/student/courses" }`
 * `/student/courses` → `{ locale: "en", pathnameWithoutLocale: "/student/courses" }`
 */
export function stripLocalePrefix(pathname: string): {
  locale: AppLocale;
  pathnameWithoutLocale: string;
} {
  const segments = pathname.split("/").filter(Boolean);
  const first = segments[0];

  if (first && isAppLocale(first) && first !== routing.defaultLocale) {
    const rest = segments.slice(1);
    return {
      locale: first,
      pathnameWithoutLocale: rest.length ? `/${rest.join("/")}` : "/",
    };
  }

  return {
    locale: routing.defaultLocale,
    pathnameWithoutLocale: pathname || "/",
  };
}

/** Prefixed path for redirects when locale is not the default. */
export function withLocalePrefix(pathname: string, locale: AppLocale): string {
  const path = pathname.startsWith("/") ? pathname : `/${pathname}`;
  if (locale === routing.defaultLocale) return path;
  if (path === "/") return `/${locale}`;
  return `/${locale}${path}`;
}
