import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { CourseOption, EnrollmentProgressRow } from "@/features/progress/staff-queries";

function progressLabel(row: EnrollmentProgressRow): string {
  if (row.total === 0) return "No steps";
  return `${row.completed}/${row.total} · ${row.percent}%`;
}

export function EnrollmentProgressList({
  title,
  description,
  basePath,
  studentRecordBasePath,
  courses,
  rows,
  selectedCourseId,
  showBilling,
  expiringSoon = false,
}: {
  title: string;
  description: string;
  basePath: string;
  /** When set, student name also links to the Student Record hub (shorter path to extend access). */
  studentRecordBasePath?: string;
  courses: CourseOption[];
  rows: EnrollmentProgressRow[];
  selectedCourseId: string | null;
  showBilling: boolean;
  expiringSoon?: boolean;
}) {
  const hasFilters = !!selectedCourseId || expiringSoon;
  const colCount = showBilling ? 8 : 7;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        <p className="text-sm text-slate-500">{description}</p>
      </div>

      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="min-w-64">
          <Label htmlFor="enrollment-course">Course</Label>
          <Select
            id="enrollment-course"
            name="course"
            defaultValue={selectedCourseId || ""}
          >
            <option value="">All courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </Select>
        </div>
        <label className="flex h-11 items-center gap-2 text-sm text-slate-700">
          <input type="checkbox" name="expiring" value="soon" defaultChecked={expiringSoon} />
          Expiring soon
        </label>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
        {hasFilters ? (
          <Link
            href={basePath}
            className="h-11 px-2 text-sm font-medium leading-[2.75rem] text-slate-600 hover:text-brand-700"
          >
            Clear filters
          </Link>
        ) : null}
      </form>

      <Card className="overflow-hidden p-0">
        <CardHeader className="border-b border-slate-100 p-4">
          <CardTitle>Learners ({rows.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Student</th>
                  <th className="px-6 py-3">Course</th>
                  <th className="px-6 py-3">Progress</th>
                  <th className="px-6 py-3">Last activity</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Expires</th>
                  {showBilling ? <th className="px-6 py-3">Stripe / WP</th> : null}
                  <th className="px-6 py-3">Enrolled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.length > 0 ? (
                  rows.map((row) => (
                    <tr key={row.enrollmentId} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4">
                        <Link
                          href={`${basePath}/${row.enrollmentId}`}
                          className="font-semibold text-slate-900 hover:text-brand-700"
                        >
                          {row.studentName}
                        </Link>
                        <div className="text-xs text-slate-500">{row.email}</div>
                        {studentRecordBasePath ? (
                          <Link
                            href={`${studentRecordBasePath}/${row.studentId}`}
                            className="mt-1 inline-block text-xs font-semibold text-brand-600 hover:text-brand-700"
                          >
                            Student record
                          </Link>
                        ) : null}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">{row.courseTitle}</td>
                      <td className="px-6 py-4">
                        <Link
                          href={`${basePath}/${row.enrollmentId}`}
                          className="hover:text-brand-700"
                        >
                          {progressLabel(row)}
                        </Link>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {row.lastActivityAt ? formatDateTime(row.lastActivityAt) : "No activity"}
                      </td>
                      <td className="px-6 py-4">
                        <Badge variant={row.status === "active" ? "success" : "default"}>
                          {row.status}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {row.expiresAt ? formatDateTime(row.expiresAt) : "—"}
                      </td>
                      {showBilling ? (
                        <td className="px-6 py-4 text-xs text-slate-500">
                          {row.stripeSubscriptionId || row.wordpressEnrollmentId || "—"}
                        </td>
                      ) : null}
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {formatDate(row.enrolledAt)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={colCount} className="px-6 py-8 text-center text-slate-500">
                      <p>No enrollments match these filters.</p>
                      {hasFilters ? (
                        <Link
                          href={basePath}
                          className="mt-2 inline-block text-sm font-semibold text-brand-600 hover:text-brand-700"
                        >
                          Clear filters
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
