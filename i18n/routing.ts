import { defineRouting } from "next-intl/routing";

export const locales = ["en", "th", "zh"] as const;
export type AppLocale = (typeof locales)[number];

export const routing = defineRouting({
  locales,
  defaultLocale: "en",
  localePrefix: "as-needed",
});

export function isAppLocale(value: string): value is AppLocale {
  return (locales as readonly string[]).includes(value);
}

/** Map UI locale to BCP 47 tag for Intl formatters. */
export function toIntlLocale(locale: string): string {
  switch (locale) {
    case "th":
      return "th-TH";
    case "zh":
      return "zh-CN";
    default:
      return "en-US";
  }
}

export const APP_TIME_ZONE = "Asia/Bangkok";
