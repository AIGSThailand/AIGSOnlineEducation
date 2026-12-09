import type { Metadata } from "next";
import type { ReactNode } from "react";
import Script from "next/script";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, setRequestLocale } from "next-intl/server";
import { Noto_Sans_SC, Noto_Sans_Thai, Source_Sans_3, Source_Serif_4 } from "next/font/google";
import { routing, isAppLocale } from "@/i18n/routing";

const sans = Source_Sans_3({
  subsets: ["latin", "latin-ext"],
  variable: "--font-aigs-sans",
  display: "swap",
});

const display = Source_Serif_4({
  subsets: ["latin", "latin-ext"],
  variable: "--font-aigs-display",
  display: "swap",
});

const thai = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  variable: "--font-aigs-thai",
  display: "swap",
  weight: ["400", "600", "700"],
});

const chinese = Noto_Sans_SC({
  subsets: ["latin"],
  variable: "--font-aigs-zh",
  display: "swap",
  weight: ["400", "600", "700"],
});

export const metadata: Metadata = {
  title: "AIGS Online Education Platform",
  description:
    "Explore online courses from AIGS. Build your knowledge of gems and jewelry with structured lessons and track your learning progress.",
};

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: { locale: string };
}) {
  const locale = params.locale;
  if (!isAppLocale(locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  const fontVars = [sans.variable, display.variable];
  if (locale === "th") fontVars.push(thai.variable);
  if (locale === "zh") fontVars.push(chinese.variable);

  const localeFontClass =
    locale === "th" ? thai.className : locale === "zh" ? chinese.className : "";

  return (
    <html lang={locale} className={fontVars.join(" ")}>
      <body
        className={`min-h-screen bg-slate-50 font-sans text-slate-900 antialiased ${localeFontClass}`}
      >
        <NextIntlClientProvider messages={messages}>{children}</NextIntlClientProvider>
        <Script
          src="https://mcp.figma.com/mcp/html-to-design/capture.js"
          strategy="afterInteractive"
        />
      </body>
    </html>
  );
}
