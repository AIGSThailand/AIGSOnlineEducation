"use client";

import { useEffect, useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link, usePathname } from "@/i18n/navigation";
import { BrandLogo } from "@/components/public/brand-logo";
import { PublicLinkButton } from "@/components/public/public-button";
import { LocaleSwitcher } from "@/components/i18n/locale-switcher";

export function PublicHeader({
  dashboardHref,
  userLabel,
}: {
  dashboardHref?: string;
  userLabel?: string;
}) {
  const t = useTranslations("Nav");
  const tCommon = useTranslations("Common");
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelId = useId();

  const NAV = [
    { href: "/courses", label: t("courses") },
    { href: "/#about-aigs", label: t("about") },
    { href: "/help", label: t("help") },
    { href: "/contact", label: t("contact") },
  ] as const;

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const linkClass = (href: string) =>
    cn(
      "rounded-md px-2 py-2 text-xs font-bold uppercase tracking-wide text-white/80 transition-colors hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white",
      (href === "/courses" && pathname.startsWith("/courses")) ||
        (href !== "/courses" && pathname === href)
        ? "text-white"
        : null
    );

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[var(--brand-chrome)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--brand-chrome)] focus:shadow"
      >
        {tCommon("skipToContent")}
      </a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link href="/" aria-label="AIGS Online Education home" className="shrink-0">
          <BrandLogo variant="white" priority />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={linkClass(item.href)}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <LocaleSwitcher variant="onChrome" />
          {dashboardHref ? (
            <>
              <Link href={dashboardHref} className={linkClass(dashboardHref)}>
                {t("myLearning")}
              </Link>
              <PublicLinkButton href={dashboardHref} variant="onChrome">
                {userLabel || t("dashboard")}
              </PublicLinkButton>
            </>
          ) : (
            <>
              <Link href="/login" className={linkClass("/login")}>
                {t("signIn")}
              </Link>
              <PublicLinkButton href="/register" variant="onChrome">
                {t("getStarted")}
              </PublicLinkButton>
            </>
          )}
        </div>

        <button
          type="button"
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm border border-white/30 text-white lg:hidden"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
        >
          <span className="sr-only">{open ? tCommon("closeMenu") : tCommon("openMenu")}</span>
          {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
        </button>
      </div>

      {open ? (
        <div
          id={panelId}
          className="border-t border-white/10 bg-[var(--brand-chrome)] px-5 py-4 lg:hidden"
        >
          <div className="mb-3">
            <LocaleSwitcher variant="onChrome" />
          </div>
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(linkClass(item.href), "px-3")}
                onClick={() => setOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            {dashboardHref ? (
              <PublicLinkButton href={dashboardHref} variant="onChrome" className="mt-3 w-full">
                {t("myLearning")}
              </PublicLinkButton>
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn(linkClass("/login"), "px-3")}
                  onClick={() => setOpen(false)}
                >
                  {t("signIn")}
                </Link>
                <PublicLinkButton href="/register" variant="onChrome" className="mt-3 w-full">
                  {t("getStarted")}
                </PublicLinkButton>
              </>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
