import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import {
  getStaffCapabilities,
  requireStudentRecordsStaff,
} from "@/lib/auth/staff";
import {
  getStudentRecordHeader,
  getStudentRecordRelatedCounts,
  listQuizAttemptsPage,
  listStudentCertificatesForRecord,
  listStudentCoursesPage,
  listStudentEnrollmentsForRecord,
  listStudentOrdersForRecord,
  listStudentSupportTicketsForRecord,
} from "@/features/students/queries";
import {
  parseStudentRecordTab,
  StudentRecordTabs,
} from "@/components/students/student-record-tabs";
import { StudentRecordRelatedLinks } from "@/components/students/student-record-related-links";
import { StudentRecordActions } from "@/components/students/student-record-actions";
import { StudentCoursesPanel } from "@/components/students/student-courses-panel";
import { StudentQuizAttemptsPanel } from "@/components/students/student-quiz-attempts-panel";
import { StudentExamResultsPanel } from "@/components/students/student-exam-results-panel";
import { StudentOrdersPanel } from "@/components/students/student-orders-panel";
import { StudentCertificatesPanel } from "@/components/students/student-certificates-panel";
import { StudentSupportPanel } from "@/components/students/student-support-panel";
import { AdminPageHeader } from "@/components/admin/page-header";
import { formatDate } from "@/lib/utils";

export default async function AdminStudentRecordPage({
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
  await requireStudentRecordsStaff();
  const t = await getTranslations("AdminStudents");
  const { platformAdmin, orders: canOrders } = await getStaffCapabilities();
  const staffTabs = { orders: canOrders && platformAdmin, records: true };

  const header = await getStudentRecordHeader(params.userId);
  if (!header) notFound();

  const tab = parseStudentRecordTab(searchParams?.tab, staffTabs);
  const courseId = searchParams?.course?.trim() || null;
  const page = Math.max(1, Number(searchParams?.page || "1") || 1);
  const basePath = "/admin/students";

  const relatedCounts = await getStudentRecordRelatedCounts(params.userId);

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

  const orderRows =
    tab === "orders" && staffTabs.orders
      ? await listStudentOrdersForRecord(params.userId)
      : [];
  const certificates =
    tab === "certificates" ? await listStudentCertificatesForRecord(params.userId) : [];
  const tickets =
    tab === "support" ? await listStudentSupportTicketsForRecord(params.userId) : [];

  const courseFilters = Array.from(
    new Map(
      enrollmentsForFilters.map((e) => [e.courseId, { id: e.courseId, title: e.courseTitle }])
    ).values()
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        backHref="/admin/students"
        backLabel={t("backToStudents")}
        title={header.displayName}
        description={`${header.email} · ${t("joinedLabel", { date: formatDate(header.createdAt) })}`}
      />

      <StudentRecordActions userId={header.id} emailConfirmed={header.emailConfirmed} />

      {platformAdmin ? (
        <StudentRecordRelatedLinks
          userId={header.id}
          counts={relatedCounts}
          basePath={basePath}
        />
      ) : (
        <div className="flex flex-wrap gap-3 rounded-sm border border-[var(--border)] bg-slate-50 px-4 py-3 text-sm">
          <span className="font-medium text-slate-700">Related</span>
          <Link
            href={`${basePath}/${header.id}?tab=certificates`}
            className="text-brand-700 hover:text-brand-800"
          >
            Certificates ({relatedCounts.certificates})
          </Link>
          <Link
            href={`${basePath}/${header.id}?tab=support`}
            className="text-brand-700 hover:text-brand-800"
          >
            Support ({relatedCounts.supportTickets})
          </Link>
        </div>
      )}

      <StudentRecordTabs
        userId={header.id}
        active={tab}
        basePath={basePath}
        staffTabs={staffTabs}
      />

      {tab === "courses" && coursesPage ? (
        <StudentCoursesPanel
          rows={coursesPage.rows}
          enrollmentBasePath="/admin/enrollments"
          userId={header.id}
          basePath={basePath}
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
          basePath={basePath}
          page={attemptsPage.page}
          totalPages={attemptsPage.totalPages}
          total={attemptsPage.total}
        />
      ) : null}
      {tab === "exams" ? <StudentExamResultsPanel /> : null}
      {tab === "orders" && staffTabs.orders ? <StudentOrdersPanel orders={orderRows} /> : null}
      {tab === "certificates" ? (
        <StudentCertificatesPanel certificates={certificates} />
      ) : null}
      {tab === "support" ? (
        <StudentSupportPanel
          tickets={tickets}
          detailBasePath={platformAdmin ? "/admin/support" : null}
        />
      ) : null}
    </div>
  );
}
