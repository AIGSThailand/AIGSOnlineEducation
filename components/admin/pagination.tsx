import { Link } from "@/i18n/navigation";

type AdminPaginationProps = {
  page: number;
  totalPages: number;
  prevHref?: string;
  nextHref?: string;
  prevLabel: string;
  nextLabel: string;
};

export function AdminPagination({
  page,
  totalPages,
  prevHref,
  nextHref,
  prevLabel,
  nextLabel,
}: AdminPaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <div className="flex items-center justify-between border-t border-[var(--admin-border)] px-6 py-3 text-sm">
      {prevHref && page > 1 ? (
        <Link href={prevHref} className="font-medium text-[var(--admin-accent)] hover:text-[var(--admin-accent-hover)]">
          ← {prevLabel}
        </Link>
      ) : (
        <span />
      )}
      {nextHref && page < totalPages ? (
        <Link href={nextHref} className="font-medium text-[var(--admin-accent)] hover:text-[var(--admin-accent-hover)]">
          {nextLabel} →
        </Link>
      ) : (
        <span />
      )}
    </div>
  );
}
