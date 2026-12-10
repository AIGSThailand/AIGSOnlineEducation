import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import type { StudentQuizAttemptRow } from "@/features/students/queries";

function outcomeBadge(outcome: StudentQuizAttemptRow["outcome"]) {
  if (outcome === "passed") return <Badge variant="success">Passed</Badge>;
  if (outcome === "not_passed") return <Badge variant="danger">Not passed</Badge>;
  return <Badge variant="outline">In progress</Badge>;
}

function buildHref(
  basePath: string,
  userId: string,
  params: { courseId?: string | null; outcome?: string; page?: number }
) {
  const sp = new URLSearchParams();
  sp.set("tab", "quizzes");
  if (params.courseId) sp.set("course", params.courseId);
  if (params.outcome && params.outcome !== "all") sp.set("outcome", params.outcome);
  if (params.page && params.page > 1) sp.set("page", String(params.page));
  return `${basePath}/${userId}?${sp.toString()}`;
}

export function StudentQuizAttemptsPanel({
  attempts,
  userId,
  selectedCourseId,
  selectedOutcome = "all",
  courses,
  basePath,
  page = 1,
  totalPages = 1,
  total = 0,
}: {
  attempts: StudentQuizAttemptRow[];
  userId: string;
  selectedCourseId: string | null;
  selectedOutcome?: "all" | "passed" | "not_passed" | "in_progress";
  courses: { id: string; title: string }[];
  basePath: string;
  page?: number;
  totalPages?: number;
  total?: number;
}) {
  const outcomes = [
    { id: "all", label: "All results" },
    { id: "passed", label: "Passed" },
    { id: "not_passed", label: "Not passed" },
    { id: "in_progress", label: "In progress" },
  ] as const;

  return (
    <div className="space-y-4">
      {courses.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <Link
            href={buildHref(basePath, userId, { outcome: selectedOutcome })}
            className={`rounded-sm px-3 py-1.5 text-sm font-medium ${
              !selectedCourseId
                ? "bg-brand-600 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            All courses
          </Link>
          {courses.map((course) => (
            <Link
              key={course.id}
              href={buildHref(basePath, userId, {
                courseId: course.id,
                outcome: selectedOutcome,
              })}
              className={`rounded-sm px-3 py-1.5 text-sm font-medium ${
                selectedCourseId === course.id
                  ? "bg-brand-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {course.title}
            </Link>
          ))}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {outcomes.map((item) => (
          <Link
            key={item.id}
            href={buildHref(basePath, userId, {
              courseId: selectedCourseId,
              outcome: item.id,
            })}
            className={`rounded-sm px-3 py-1.5 text-sm font-medium ${
              selectedOutcome === item.id
                ? "bg-slate-800 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {item.label}
          </Link>
        ))}
      </div>

      {attempts.length === 0 ? (
        <p className="rounded-sm border border-[var(--border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
          No quiz attempts yet for this student.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-sm border border-[var(--border)] bg-white">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Course</th>
                <th className="px-4 py-3">Quiz</th>
                <th className="px-4 py-3">Attempt</th>
                <th className="px-4 py-3">Score</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {attempts.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/50">
                  <td className="px-4 py-3">{row.courseTitle}</td>
                  <td className="px-4 py-3 font-medium text-slate-900">{row.quizTitle}</td>
                  <td className="px-4 py-3">{row.attemptNumber}</td>
                  <td className="px-4 py-3">
                    {row.submittedAt
                      ? `${row.percentage ?? 0}%${
                          row.pointsPossible != null
                            ? ` (${row.pointsEarned ?? 0}/${row.pointsPossible})`
                            : ""
                        }`
                      : "—"}
                  </td>
                  <td className="px-4 py-3">{outcomeBadge(row.outcome)}</td>
                  <td className="px-4 py-3 text-slate-500">
                    {row.submittedAt
                      ? formatDateTime(row.submittedAt)
                      : `Started ${formatDateTime(row.startedAt)}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-4 py-2 text-xs text-slate-500">
            <p>
              {total} attempt{total === 1 ? "" : "s"} · page {page} of {totalPages}
            </p>
            <div className="flex gap-2">
              {page > 1 ? (
                <Link
                  href={buildHref(basePath, userId, {
                    courseId: selectedCourseId,
                    outcome: selectedOutcome,
                    page: page - 1,
                  })}
                  className="font-semibold text-brand-600 hover:text-brand-700"
                >
                  Previous
                </Link>
              ) : null}
              {page < totalPages ? (
                <Link
                  href={buildHref(basePath, userId, {
                    courseId: selectedCourseId,
                    outcome: selectedOutcome,
                    page: page + 1,
                  })}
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
