import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireStudentRecordsStaff } from "@/lib/auth/staff";
import { listStudentsForStaff } from "@/features/students/queries";
import { AdminPageHeader } from "@/components/admin/page-header";
import { AdminFilterBar } from "@/components/admin/filter-bar";
import { AdminDataTable } from "@/components/admin/data-table";
import { AdminEmptyState } from "@/components/admin/empty-state";
import { AdminErrorState } from "@/components/admin/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/utils";

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams?: { q?: string };
}) {
  await requireStudentRecordsStaff();
  const t = await getTranslations("AdminStudents");
  const q = searchParams?.q?.trim() || "";
  const result = await listStudentsForStaff(q);
  const retryHref = q ? `/admin/students?q=${encodeURIComponent(q)}` : "/admin/students";

  return (
    <div className="space-y-6">
      <AdminPageHeader title={t("listTitle")} description={t("listDescription")} />

      <AdminFilterBar className="sm:grid-cols-[1fr_auto_auto] lg:grid-cols-[1fr_auto_auto]">
        <div>
          <Label htmlFor="student-search">{t("searchLabel")}</Label>
          <Input
            id="student-search"
            name="q"
            defaultValue={q}
            placeholder={t("searchPlaceholder")}
          />
        </div>
        <div className="flex items-end">
          <Button type="submit" variant="secondary" className="w-full sm:w-auto">
            {t("searchAction")}
          </Button>
        </div>
        {q ? (
          <div className="flex items-end">
            <Link
              href="/admin/students"
              className="inline-flex h-11 items-center text-sm font-medium text-[var(--admin-ink-muted)] hover:text-[var(--admin-accent-hover)]"
            >
              {t("clearSearch")}
            </Link>
          </div>
        ) : null}
      </AdminFilterBar>

      {result.error ? (
        <AdminErrorState
          title={t("errorTitle")}
          description={t("errorDescription")}
          action={
            <Link
              href={retryHref}
              className="inline-flex text-sm font-semibold text-rose-900 underline hover:no-underline"
            >
              {t("errorRetry")}
            </Link>
          }
        />
      ) : (
        <AdminDataTable title={t("tableTitle", { count: result.rows.length })}>
          <table className="w-full text-left text-sm text-[var(--admin-ink-muted)]">
            <thead className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-muted)] text-xs font-semibold uppercase text-[var(--admin-ink-muted)]">
              <tr>
                <th className="px-6 py-3">{t("colStudent")}</th>
                <th className="px-6 py-3">{t("colEnrollments")}</th>
                <th className="px-6 py-3">{t("colJoined")}</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {result.rows.length === 0 ? (
                <tr>
                  <td colSpan={4}>
                    {q ? (
                      <AdminEmptyState
                        title={t("emptyFilteredTitle")}
                        action={
                          <Link
                            href="/admin/students"
                            className="inline-block text-sm font-semibold text-[var(--admin-accent)] hover:text-[var(--admin-accent-hover)]"
                          >
                            {t("clearSearch")}
                          </Link>
                        }
                      />
                    ) : (
                      <AdminEmptyState
                        title={t("emptyTitle")}
                        description={t("emptyDescription")}
                      />
                    )}
                  </td>
                </tr>
              ) : (
                result.rows.map((s) => (
                  <tr key={s.id} className="hover:bg-[var(--admin-surface-muted)]/60">
                    <td className="px-6 py-4">
                      <div className="font-medium text-[var(--admin-ink)]">{s.displayName}</div>
                      <div className="text-xs text-[var(--admin-ink-muted)]">{s.email}</div>
                    </td>
                    <td className="px-6 py-4">{s.enrollmentCount}</td>
                    <td className="px-6 py-4 text-[var(--admin-ink-muted)]">
                      {formatDate(s.createdAt)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/students/${s.id}`}
                        className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--admin-accent)] hover:text-[var(--admin-accent-hover)]"
                      >
                        {t("openRecord")}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </AdminDataTable>
      )}
    </div>
  );
}
