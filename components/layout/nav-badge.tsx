import { cn } from "@/lib/utils";

export function NavBadge({ count, active }: { count?: number; active?: boolean }) {
  if (!count || count < 1) return null;
  const label = count > 99 ? "99+" : String(count);
  return (
    <span
      className={cn(
        "ml-auto inline-flex min-w-5 items-center justify-center rounded-sm px-1.5 py-0.5 text-[10px] font-bold leading-none",
        active
          ? "bg-white/20 text-white"
          : "bg-[var(--brand-primary)] text-white"
      )}
      aria-label={`${count} needing attention`}
    >
      {label}
    </span>
  );
}
