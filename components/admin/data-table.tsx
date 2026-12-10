import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type AdminDataTableProps = {
  title: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
};

export function AdminDataTable({
  title,
  subtitle,
  children,
  footer,
  className,
}: AdminDataTableProps) {
  return (
    <Card className={cn("overflow-hidden p-0", className)}>
      <CardHeader className="mb-0 border-b border-[var(--admin-border)] bg-[var(--admin-surface)] p-4">
        <CardTitle className="text-[var(--admin-ink)]">
          {title}
          {subtitle ? (
            <span className="ml-2 text-sm font-normal text-[var(--admin-ink-muted)]">
              {subtitle}
            </span>
          ) : null}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">{children}</div>
        {footer}
      </CardContent>
    </Card>
  );
}
