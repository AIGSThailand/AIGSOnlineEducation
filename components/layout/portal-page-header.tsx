import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

type PortalPageHeaderProps = {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  backHref?: string;
  backLabel?: string;
};

export function PortalPageHeader({
  title,
  description,
  actions,
  backHref,
  backLabel,
}: PortalPageHeaderProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 space-y-1">
        {backHref && backLabel ? (
          <Link
            href={backHref}
            className="inline-block text-sm text-[var(--text-secondary)] hover:text-[var(--brand-primary)]"
          >
            ← {backLabel}
          </Link>
        ) : null}
        <h1 className="break-words text-2xl font-bold tracking-tight text-[var(--text-primary)]">
          {title}
        </h1>
        {description ? (
          typeof description === "string" ? (
            <p className="text-sm text-[var(--text-secondary)]">{description}</p>
          ) : (
            <div className="text-sm text-[var(--text-secondary)]">{description}</div>
          )
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
