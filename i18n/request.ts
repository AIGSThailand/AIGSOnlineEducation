import { getRequestConfig } from "next-intl/server";
import type { AbstractIntlMessages } from "next-intl";
import { getMergedUiMessages } from "@/features/i18n/queries";
import { routing, type AppLocale } from "./routing";

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;

  if (!locale || !routing.locales.includes(locale as AppLocale)) {
    locale = routing.defaultLocale;
  }

  const messages = (await getMergedUiMessages(locale as AppLocale)) as AbstractIntlMessages;

  return {
    locale,
    messages,
  };
});
