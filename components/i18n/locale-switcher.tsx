"use client";

import { useLocale, useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { routing, type AppLocale } from "@/i18n/routing";
import { LocaleFlag } from "@/components/i18n/locale-flags";
import { cn } from "@/lib/utils";

export function LocaleSwitcher({
  className,
  variant = "default",
}: {
  className?: string;
  variant?: "default" | "onChrome" | "compact";
}) {
  const t = useTranslations("Locale");
  const tCommon = useTranslations("Common");
  const locale = useLocale() as AppLocale;
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div
      role="group"
      aria-label={tCommon("language")}
      className={cn("inline-flex items-center gap-1", className)}
    >
      {routing.locales.map((code) => {
        const active = code === locale;
        return (
          <button
            key={code}
            type="button"
            onClick={() => {
              if (code !== locale) router.replace(pathname, { locale: code });
            }}
            aria-label={t(code)}
            aria-pressed={active}
            title={t(code)}
            className={cn(
              "inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm border transition-colors",
              variant === "compact" ? "min-h-9 min-w-9" : null,
              variant === "onChrome"
                ? active
                  ? "border-white bg-white/20"
                  : "border-white/30 hover:border-white/60 hover:bg-white/10"
                : active
                  ? "border-[var(--brand-chrome)] bg-[var(--surface-muted)]"
                  : "border-[var(--border)] hover:bg-[var(--surface-muted)]"
            )}
          >
            <LocaleFlag locale={code} className="rounded-[2px] shadow-sm" />
          </button>
        );
      })}
    </div>
  );
}
