import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import type { EnrollmentProgressRow } from "@/features/progress/staff-queries";

export function StudentCoursesPanel({
  rows,
  enrollmentBasePath,
}: {
  rows: EnrollmentProgressRow[];
  enrollmentBasePath: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="rounded-sm border border-[var(--border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
        No course enrollments for this student in your scope.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-sm border border-[var(--border)] bg-white">
      <table className="w-full text-left text-sm text-slate-700">
        <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Course</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Progress</th>
            <th className="px-4 py-3">Last activity</th>
            <th className="px-4 py-3" />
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
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
        Progress uses Done / Not complete for lessons and quizzes. Not complete does not mean
        failed — see Quiz Attempts for scores and pass/fail.
      </p>
    </div>
  );
}
