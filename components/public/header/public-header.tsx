"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useState } from "react";
import { Menu, Search, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/public/brand-logo";
import { PublicLinkButton } from "@/components/public/public-button";

const NAV = [
  { href: "/courses", label: "Courses" },
  { href: "/#about-aigs", label: "About AIGS" },
  { href: "/help", label: "Help & FAQs" },
  { href: "/contact", label: "Contact us" },
] as const;

export function PublicHeader({
  dashboardHref,
  userLabel,
}: {
  dashboardHref?: string;
  userLabel?: string;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelId = useId();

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
        Skip to content
      </a>
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5 sm:px-8">
        <Link href="/" aria-label="AIGS Online Education home" className="shrink-0">
          <BrandLogo variant="white" priority />
        </Link>

        <form
          action="/courses"
          role="search"
          className="hidden min-w-0 max-w-xs flex-1 items-center rounded-sm bg-white p-1 pl-4 lg:flex"
        >
          <label htmlFor="header-course-search" className="sr-only">
            Search courses
          </label>
          <input
            id="header-course-search"
            name="q"
            type="search"
            placeholder="What would you like to learn?"
            className="min-w-0 flex-1 rounded-sm bg-transparent py-2 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
          />
          <button
            type="submit"
            aria-label="Search courses"
            className="rounded-sm bg-brand-50 p-2.5 text-brand-700 hover:bg-brand-100"
          >
            <Search className="h-4 w-4" />
          </button>
        </form>
        <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
          {NAV.map((item) => (
            <Link key={item.href} href={item.href} className={linkClass(item.href)}>
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {dashboardHref ? (
            <>
              <Link href={dashboardHref} className={linkClass(dashboardHref)}>
                My Learning
              </Link>
              <PublicLinkButton href={dashboardHref} variant="onChrome">
                {userLabel || "Dashboard"}
              </PublicLinkButton>
            </>
          ) : (
            <>
              <Link href="/login" className={linkClass("/login")}>
                Sign in
              </Link>
              <PublicLinkButton href="/register" variant="onChrome">
                Get started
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
          <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
          {open ? <X className="h-5 w-5" aria-hidden /> : <Menu className="h-5 w-5" aria-hidden />}
        </button>
      </div>

      {open ? (
        <div
          id={panelId}
          className="border-t border-white/10 bg-[var(--brand-chrome)] px-5 py-4 lg:hidden"
        >
          <form
            action="/courses"
            role="search"
            className="mb-4 flex items-center rounded-sm bg-white p-1 pl-3"
            onSubmit={() => setOpen(false)}
          >
            <label htmlFor="header-course-search-mobile" className="sr-only">
              Search courses
            </label>
            <input
              id="header-course-search-mobile"
              name="q"
              type="search"
              placeholder="Search courses"
              className="min-w-0 flex-1 rounded-sm bg-transparent py-2.5 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
            />
            <button
              type="submit"
              aria-label="Search courses"
              className="rounded-sm bg-brand-50 p-2.5 text-brand-700 hover:bg-brand-100"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>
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
                My Learning
              </PublicLinkButton>
            ) : (
              <>
                <Link
                  href="/login"
                  className={cn(linkClass("/login"), "px-3")}
                  onClick={() => setOpen(false)}
                >
                  Sign in
                </Link>
                <PublicLinkButton href="/register" variant="onChrome" className="mt-3 w-full">
                  Get started
                </PublicLinkButton>
              </>
            )}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
