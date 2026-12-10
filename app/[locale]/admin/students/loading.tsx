import { getTranslations } from "next-intl/server";
import { Skeleton } from "@/components/ui/skeleton";

export default async function AdminStudentsLoading() {
  const t = await getTranslations("AdminStudents");

  return (
    <div className="space-y-6" aria-busy="true" aria-label={t("loadingLabel")}>
      <div className="space-y-2">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>

      <div className="grid gap-3 rounded-sm border border-[var(--admin-border)] bg-[var(--admin-surface)] p-4 sm:grid-cols-[1fr_auto_auto] lg:grid-cols-[1fr_auto_auto]">
        <Skeleton className="h-16" />
        <Skeleton className="h-10 self-end" />
        <Skeleton className="h-10 self-end" />
      </div>

      <div className="overflow-hidden rounded-sm border border-[var(--admin-border)] bg-[var(--admin-surface)]">
        <div className="border-b border-[var(--admin-border)] p-4">
          <Skeleton className="h-5 w-48" />
        </div>
        <div className="space-y-3 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
