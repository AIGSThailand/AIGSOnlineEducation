import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export type AdminFilterPillItem = {
  label: string;
  href: string;
  active: boolean;
};

type AdminFilterPillsProps = {
  items: AdminFilterPillItem[];
  className?: string;
};

export function AdminFilterPills({ items, className }: AdminFilterPillsProps) {
  return (
    <div className={cn("flex flex-wrap gap-2", className)}>
      {items.map((item) => (
        <Link
          key={item.href + item.label}
          href={item.href}
          aria-current={item.active ? "page" : undefined}
          className={cn(
            "rounded-sm px-3 py-1.5 text-sm font-medium capitalize",
            item.active
              ? "bg-brand-600 text-white"
              : "bg-[var(--admin-surface-muted)] text-[var(--admin-ink-muted)] hover:bg-[var(--admin-border)]"
          )}
        >
          {item.label}
        </Link>
      ))}
    </div>
  );
}
