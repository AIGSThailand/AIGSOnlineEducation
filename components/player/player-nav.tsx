"use client";

import { Link } from "@/i18n/navigation";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import type { PlayerStep } from "@/features/player/types";

interface PlayerNavProps {
  prev: PlayerStep | null;
  next: PlayerStep | null;
  nextLocked: boolean;
  emphasizeNext?: boolean;
}

export function PlayerNav({ prev, next, nextLocked, emphasizeNext = true }: PlayerNavProps) {
  const t = useTranslations("Player");
  const base =
    "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-sm px-4 text-sm font-bold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand-primary)]";

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        {prev ? (
          <Link
            href={prev.href}
            className={`${base} border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-[var(--surface-muted)]`}
          >
            <ChevronLeft className="h-4 w-4" aria-hidden />
            {t("previous")}
          </Link>
        ) : (
          <span />
        )}

        {next && !nextLocked ? (
          <Link
            href={next.href}
            className={`${base} ${emphasizeNext
              ? "bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)]"
              : "border border-[var(--border-strong)] hover:bg-[var(--surface-muted)]"}`}
          >
            {t("next")}
            <ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : next && nextLocked ? (
          <span
            className={`${base} cursor-not-allowed border border-[var(--border)] bg-[var(--surface-muted)] text-[var(--text-secondary)]`}
            aria-disabled="true"
          >
            <Lock className="h-3.5 w-3.5" aria-hidden />
            {t("nextLocked")}
          </span>
        ) : (
          <span className="hidden sm:block" />
        )}
      </div>

      {next && nextLocked ? (
        <p className="text-center text-sm text-[var(--text-secondary)] sm:text-right" role="status">
          {t("unlockNext", { title: next.title })}
        </p>
      ) : null}
    </div>
  );
}
