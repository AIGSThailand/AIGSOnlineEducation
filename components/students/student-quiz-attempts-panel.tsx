import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import type { StudentQuizAttemptRow } from "@/features/students/queries";

function outcomeBadge(outcome: StudentQuizAttemptRow["outcome"]) {
  if (outcome === "passed") return <Badge variant="success">Passed</Badge>;
  if (outcome === "not_passed") return <Badge variant="danger">Not passed</Badge>;
  return <Badge variant="outline">In progress</Badge>;
}

export function StudentQuizAttemptsPanel({
  attempts,
  userId,
  selectedCourseId,
  courses,
  basePath,
}: {
  attempts: StudentQuizAttemptRow[];
  userId: string;
  selectedCourseId: string | null;
  courses: { id: string; title: string }[];
  basePath: string;
}) {
  return (
    <div className="space-y-4">
      {courses.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          <Link
            href={`${basePath}/${userId}?tab=quizzes`}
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
              href={`${basePath}/${userId}?tab=quizzes&course=${course.id}`}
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
        </div>
      )}
    </div>
  );
}
