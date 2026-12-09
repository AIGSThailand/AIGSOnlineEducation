"use client";

import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { BrandLogo } from "@/components/public/brand-logo";
import { NavBadge } from "@/components/layout/nav-badge";
import { isNavItemActive, roleNavSections } from "@/components/layout/nav-config";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database.types";

interface SidebarProps {
  role: UserRole;
  /** Badge counts keyed by nav href (e.g. unpaid orders). */
  badges?: Partial<Record<string, number>>;
}

export function Sidebar({ role, badges }: SidebarProps) {
  const pathname = usePathname();
  const t = useTranslations("Nav");
  const sections = roleNavSections[role] || roleNavSections.student;

  return (
    <aside className="hidden min-h-0 w-64 shrink-0 flex-col overflow-hidden border-r border-[var(--border)] bg-white md:flex">
      <div className="flex h-16 shrink-0 items-center border-b border-[var(--border)] px-5">
        <Link href="/">
          <BrandLogo className="h-8" />
        </Link>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4">
        <nav className="space-y-5">
          <div className="px-3 text-xs font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)]">
            {role}
          </div>

          {sections.map((section) => (
            <div key={section.title} className="space-y-1">
              <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[var(--text-secondary)]">
                {section.title}
              </div>
              {section.items.map((item) => {
                const isActive = isNavItemActive(pathname, item.href);
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center rounded-sm px-3 py-2 text-xs font-bold uppercase tracking-wide transition-colors",
                      isActive
                        ? "bg-[var(--brand-chrome)] text-white"
                        : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
                    )}
                  >
                    <Icon
                      className={cn(
                        "mr-3 h-4 w-4",
                        isActive ? "text-white" : "text-[var(--text-secondary)]"
                      )}
                    />
                    {item.labelKey ? t(item.labelKey as never) : item.label}
                    <NavBadge count={badges?.[item.href]} active={isActive} />
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
      </div>

      <footer className="shrink-0 border-t border-[var(--border)] px-5 py-4">
        <div className="text-xs text-[var(--text-secondary)]">AIGS Platform v0.1.0</div>
      </footer>
    </aside>
  );
}
