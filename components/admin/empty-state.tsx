import type { ReactNode } from "react";

type AdminEmptyStateProps = {
  title: string;
  description?: string;
  action?: ReactNode;
};

export function AdminEmptyState({ title, description, action }: AdminEmptyStateProps) {
  return (
    <div className="px-6 py-10 text-center">
      <p className="font-medium text-[var(--admin-ink)]">{title}</p>
      {description ? (
        <p className="mt-1 text-sm text-[var(--admin-ink-muted)]">{description}</p>
      ) : null}
      {action ? <div className="mt-3">{action}</div> : null}
    </div>
  );
}
