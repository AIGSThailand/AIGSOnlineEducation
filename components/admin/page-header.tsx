import type { ReactNode } from "react";
import { Link } from "@/i18n/navigation";

type AdminPageHeaderProps = {
  title: string;
  description?: ReactNode;
  backHref?: string;
  backLabel?: string;
  actions?: ReactNode;
};

export function AdminPageHeader({
  title,
  description,
  backHref,
  backLabel,
  actions,
}: AdminPageHeaderProps) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="min-w-0 space-y-1">
        {backHref && backLabel ? (
          <Link
            href={backHref}
            className="inline-block text-sm text-[var(--admin-ink-muted)] hover:text-[var(--admin-accent-hover)]"
          >
            ← {backLabel}
          </Link>
        ) : null}
        <h1 className="text-2xl font-bold tracking-tight text-[var(--admin-ink)]">{title}</h1>
        {description ? (
          typeof description === "string" ? (
            <p className="text-sm text-[var(--admin-ink-muted)]">{description}</p>
          ) : (
            <div className="text-sm text-[var(--admin-ink-muted)]">{description}</div>
          )
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}
