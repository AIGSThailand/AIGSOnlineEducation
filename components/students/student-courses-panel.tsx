import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import type { EnrollmentProgressRow } from "@/features/progress/staff-queries";
import { ExtendEnrollmentAccess } from "@/components/students/extend-enrollment-access";

function buildCoursesHref(
  basePath: string,
  userId: string,
  params: { status?: string; page?: number }
) {
  const sp = new URLSearchParams();
  if (params.status && params.status !== "all") sp.set("status", params.status);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `${basePath}/${userId}?${qs}` : `${basePath}/${userId}`;
}

export function StudentCoursesPanel({
  rows,
  enrollmentBasePath,
  userId,
  basePath,
  status = "all",
  page = 1,
  totalPages = 1,
  total = 0,
  allowExtend = false,
}: {
  rows: EnrollmentProgressRow[];
  enrollmentBasePath: string;
  userId: string;
  basePath: string;
  status?: string;
  page?: number;
  totalPages?: number;
  total?: number;
  allowExtend?: boolean;
}) {
  const statuses = ["all", "active", "expired", "completed", "cancelled"] as const;

  return (
    <div className="space-y-4">
      <form method="get" className="flex flex-wrap items-end gap-3">
        <label className="text-sm text-slate-700">
          Status
          <select
            name="status"
            defaultValue={status}
            className="mt-1 block h-10 min-w-40 rounded-sm border border-[var(--border-strong)] bg-white px-3 text-sm"
          >
            {statuses.map((s) => (
              <option key={s} value={s}>
                {s === "all" ? "All statuses" : s}
              </option>
            ))}
          </select>
        </label>
        <button
          type="submit"
          className="h-10 rounded-sm bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700"
        >
          Filter
        </button>
      </form>

      {rows.length === 0 ? (
        <p className="rounded-sm border border-[var(--border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
          No course enrollments for this student in your scope.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-sm border border-[var(--border)] bg-white">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Progress</th>
                <th className="px-4 py-3">Last activity</th>
                <th className="px-4 py-3" />
                {allowExtend ? <th className="px-4 py-3">Access</th> : null}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.enrollmentId} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3 font-medium text-slate-900">{row.courseTitle}</td>
                  <td className="px-4 py-3">
                    <Badge variant="outline" className="capitalize">
                      {row.status}
                    </Badge>
                  </td>
                  <td className="px-4 py-3">
                    {row.total === 0
                      ? "—"
                      : `${row.completed}/${row.total} · ${row.percent}%`}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {row.lastActivityAt ? formatDateTime(row.lastActivityAt) : "No activity"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`${enrollmentBasePath}/${row.enrollmentId}`}
                      className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                    >
                      Progress detail
                    </Link>
                  </td>
                  {allowExtend ? (
                    <td className="px-4 py-3 align-top">
                      <ExtendEnrollmentAccess
                        enrollmentId={row.enrollmentId}
                        studentId={userId}
                        expiresAt={row.expiresAt}
                      />
                    </td>
                  ) : null}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
            <p>
              {total} enrollment{total === 1 ? "" : "s"} · page {page} of {totalPages}. Progress
              uses Done / Not complete — see Quiz Attempts for scores.
            </p>
            <div className="flex gap-2">
              {page > 1 ? (
                <Link
                  href={buildCoursesHref(basePath, userId, { status, page: page - 1 })}
                  className="font-semibold text-brand-600 hover:text-brand-700"
                >
                  Previous
                </Link>
              ) : null}
              {page < totalPages ? (
                <Link
                  href={buildCoursesHref(basePath, userId, { status, page: page + 1 })}
                  className="font-semibold text-brand-600 hover:text-brand-700"
                >
                  Next
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
