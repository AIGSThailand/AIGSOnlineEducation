import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth/permissions";
import {
  getStudentRecordHeader,
  listQuizAttemptsPage,
  listStudentCertificatesForRecord,
  listStudentCoursesPage,
  listStudentEnrollmentsForRecord,
} from "@/features/students/queries";
import {
  parseStudentRecordTab,
  StudentRecordTabs,
} from "@/components/students/student-record-tabs";
import { StudentCoursesPanel } from "@/components/students/student-courses-panel";
import { StudentQuizAttemptsPanel } from "@/components/students/student-quiz-attempts-panel";
import { StudentExamResultsPanel } from "@/components/students/student-exam-results-panel";
import { StudentCertificatesPanel } from "@/components/students/student-certificates-panel";
import { formatDate } from "@/lib/utils";

export default async function InstructorStudentRecordPage({
  params,
  searchParams,
}: {
  params: { userId: string };
  searchParams?: {
    tab?: string;
    course?: string;
    status?: string;
    outcome?: string;
    page?: string;
  };
}) {
  const user = await requireAuth();
  if (user.profile?.role !== "instructor" && user.profile?.role !== "admin") {
    notFound();
  }

  const header = await getStudentRecordHeader(params.userId);
  if (!header) notFound();

  const staffTabs = { orders: false, records: false };
  const tab = parseStudentRecordTab(searchParams?.tab, staffTabs);
  const courseId = searchParams?.course?.trim() || null;
  const page = Math.max(1, Number(searchParams?.page || "1") || 1);
  const recordBase = `/instructor/students/record`;

  const enrollmentsForFilters =
    tab === "quizzes" ? await listStudentEnrollmentsForRecord(params.userId) : [];

  const coursesPage =
    tab === "courses"
      ? await listStudentCoursesPage(params.userId, {
          status: searchParams?.status,
          page,
        })
      : null;

  const attemptsPage =
    tab === "quizzes"
      ? await listQuizAttemptsPage(params.userId, {
          courseId,
          outcome: searchParams?.outcome,
          page,
        })
      : null;

  const certificates =
    tab === "certificates" ? await listStudentCertificatesForRecord(params.userId) : [];

  const courseFilters = Array.from(
    new Map(
      enrollmentsForFilters.map((e) => [e.courseId, { id: e.courseId, title: e.courseTitle }])
    ).values()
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

      <StudentRecordTabs
        userId={header.id}
        active={tab}
        basePath={recordBase}
        staffTabs={staffTabs}
      />

      {tab === "courses" && coursesPage ? (
        <StudentCoursesPanel
          rows={coursesPage.rows}
          enrollmentBasePath="/instructor/students"
          userId={header.id}
          basePath={recordBase}
          status={coursesPage.status}
          page={coursesPage.page}
          totalPages={coursesPage.totalPages}
          total={coursesPage.total}
          allowExtend
        />
      ) : null}
      {tab === "quizzes" && attemptsPage ? (
        <StudentQuizAttemptsPanel
          attempts={attemptsPage.rows}
          userId={header.id}
          selectedCourseId={attemptsPage.courseId}
          selectedOutcome={attemptsPage.outcome}
          courses={courseFilters}
          basePath={recordBase}
          page={attemptsPage.page}
          totalPages={attemptsPage.totalPages}
          total={attemptsPage.total}
        />
      ) : null}
      {tab === "exams" ? <StudentExamResultsPanel /> : null}
      {tab === "certificates" ? (
        <StudentCertificatesPanel certificates={certificates} detailBasePath={null} />
      ) : null}
    </div>
  );
}
