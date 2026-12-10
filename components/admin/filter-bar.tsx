import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type AdminFilterBarProps = {
  children: ReactNode;
  className?: string;
};

export function AdminFilterBar({ children, className }: AdminFilterBarProps) {
  return (
    <form
      method="get"
      className={cn(
        "grid gap-3 rounded-sm border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 sm:grid-cols-2 lg:grid-cols-6",
        className
      )}
    >
      {children}
    </form>
  );
}
