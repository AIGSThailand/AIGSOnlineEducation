import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { AdminDataTable } from "@/components/admin/data-table";
import { AdminEmptyState } from "@/components/admin/empty-state";
import { PublicLinkButton } from "@/components/public/public-button";
import { formatDate } from "@/lib/utils";
import type { BuilderPortal, CourseListItem } from "@/features/courses/types";

interface CourseListTableProps {
  courses: CourseListItem[];
  portal: BuilderPortal;
  showInstructorColumn?: boolean;
  hasFilters?: boolean;
}

export async function CourseListTable({
  courses,
  portal,
  showInstructorColumn = false,
  hasFilters = false,
}: CourseListTableProps) {
  const t = await getTranslations("PortalLists");
  if (courses.length === 0) {
    return (
      <Card className="p-0">
        <AdminEmptyState
          title={hasFilters ? t("noMatchingCourses") : t("noCourses")}
          action={
            hasFilters ? (
              <PublicLinkButton href={`/${portal}/courses`} variant="secondary">
                {t("clearFilters")}
              </PublicLinkButton>
            ) : undefined
          }
        />
      </Card>
    );
  }

  return (
    <AdminDataTable title={t("courseCount", { count: courses.length })}>
      <table className="w-full min-w-[46rem] table-fixed text-left text-sm text-[var(--text-secondary)]">
        <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
          <tr>
            <th className="w-[40%] px-6 py-3">Course</th>
            <th className="w-[10%] whitespace-nowrap px-6 py-3">Status</th>
            {showInstructorColumn && (
              <th className="w-[16%] whitespace-nowrap px-6 py-3">Instructor</th>
            )}
            <th className="w-[10%] whitespace-nowrap px-6 py-3">Students</th>
            <th className="w-[12%] whitespace-nowrap px-6 py-3">Updated</th>
            <th className="w-[12%] whitespace-nowrap px-6 py-3 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {courses.map((course) => (
            <tr key={course.id} className="hover:bg-slate-50/50">
              <td className="px-6 py-4">
                <div className="truncate font-semibold text-slate-900" title={course.title}>
                  {course.title}
                </div>
                <div
                  className="truncate font-mono text-xs text-slate-500"
                  title={`/${course.slug}`}
                >
                  /{course.slug}
                </div>
              </td>
              <td className="px-6 py-4">
                <Badge variant={course.status === "published" ? "success" : "default"}>
                  {course.status}
                </Badge>
              </td>
              {showInstructorColumn && (
                <td className="px-6 py-4 text-xs text-slate-600">
                  <div className="truncate" title={course.instructorNames.join(", ") || undefined}>
                    {course.instructorNames.join(", ") || "—"}
                  </div>
                </td>
              )}
              <td className="px-6 py-4">{course.enrollmentCount}</td>
              <td className="px-6 py-4 text-xs text-slate-500">{formatDate(course.updatedAt)}</td>
              <td className="px-6 py-4">
                <div className="flex justify-end gap-2">
                  <PublicLinkButton
                    href={`/${portal}/courses/${course.id}/edit`}
                    variant="tertiary"
                  >
                    Edit
                  </PublicLinkButton>
                  <PublicLinkButton
                    href={`/courses/${course.id}/preview`}
                    target="_blank"
                    variant="tertiary"
                  >
                    Preview
                  </PublicLinkButton>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </AdminDataTable>
  );
}
