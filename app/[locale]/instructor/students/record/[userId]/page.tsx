import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth/permissions";
import {
  getStudentRecordHeader,
  listQuizAttemptsForStudent,
  listStudentEnrollmentsForRecord,
} from "@/features/students/queries";
import {
  parseStudentRecordTab,
  StudentRecordTabs,
} from "@/components/students/student-record-tabs";
import { StudentCoursesPanel } from "@/components/students/student-courses-panel";
import { StudentQuizAttemptsPanel } from "@/components/students/student-quiz-attempts-panel";
import { StudentExamResultsPanel } from "@/components/students/student-exam-results-panel";
import { formatDate } from "@/lib/utils";

export default async function InstructorStudentRecordPage({
  params,
  searchParams,
}: {
  params: { userId: string };
  searchParams?: { tab?: string; course?: string };
}) {
  const user = await requireAuth();
  if (user.profile?.role !== "instructor" && user.profile?.role !== "admin") {
    notFound();
  }

  const header = await getStudentRecordHeader(params.userId);
  if (!header) notFound();

  const tab = parseStudentRecordTab(searchParams?.tab);
  const courseId = searchParams?.course?.trim() || null;
  const recordBase = `/instructor/students/record`;

  const enrollments =
    tab === "courses" || tab === "quizzes"
      ? await listStudentEnrollmentsForRecord(params.userId)
      : [];

  const attempts =
    tab === "quizzes"
      ? await listQuizAttemptsForStudent(params.userId, { courseId })
      : [];

  const courseFilters = Array.from(
    new Map(enrollments.map((e) => [e.courseId, { id: e.courseId, title: e.courseTitle }])).values()
  );

  return (
    <div className="space-y-6">
      <div>
        <Link href="/instructor/students" className="text-sm text-slate-500 hover:text-brand-700">
          ← Enrolled students
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          {header.displayName}
        </h1>
        <p className="text-sm text-slate-500">
          {header.email} · Joined {formatDate(header.createdAt)}
        </p>
      </div>

      <StudentRecordTabs userId={header.id} active={tab} basePath={recordBase} />

      {tab === "courses" ? (
        <StudentCoursesPanel rows={enrollments} enrollmentBasePath="/instructor/students" />
      ) : null}
      {tab === "quizzes" ? (
        <StudentQuizAttemptsPanel
          attempts={attempts}
          userId={header.id}
          selectedCourseId={courseId}
          courses={courseFilters}
          basePath={recordBase}
        />
      ) : null}
      {tab === "exams" ? <StudentExamResultsPanel /> : null}
    </div>
  );
}
