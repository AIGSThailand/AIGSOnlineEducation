"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { NavBadge } from "@/components/layout/nav-badge";
import { isNavItemActive, roleNavSections } from "@/components/layout/nav-config";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/database.types";
import { Menu, X } from "lucide-react";

interface MobileNavProps {
  role: UserRole;
  badges?: Partial<Record<string, number>>;
}

export function MobileNav({ role, badges }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false);
  const pathname = usePathname();
  const t = useTranslations("Nav");
  const tc = useTranslations("Common");
  const sections = roleNavSections[role] || roleNavSections.student;

  return (
    <div className="md:hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="rounded-sm p-2 text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
        aria-label={isOpen ? tc("closeMenu") : tc("openMenu")}
      >
        {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </button>

      {isOpen && (
        <div className="fixed inset-x-0 top-16 z-50 max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-b border-[var(--border)] bg-white p-4">
          <nav className="space-y-5">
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
                      onClick={() => setIsOpen(false)}
                      className={cn(
                        "flex items-center rounded-sm px-3 py-2 text-xs font-bold uppercase tracking-wide",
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
      )}
    </div>
  );
}
