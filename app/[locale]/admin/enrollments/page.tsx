import { requireStudentRecordsStaff } from "@/lib/auth/staff";
import { EnrollmentProgressList } from "@/components/progress/enrollment-progress-list";
import { listEnrollmentProgress } from "@/features/progress/staff-queries";

export default async function AdminEnrollmentsPage({
  searchParams,
}: {
  searchParams?: { course?: string; expiring?: string };
}) {
  await requireStudentRecordsStaff();
  const expiringSoon = searchParams?.expiring === "soon";
  const progress = await listEnrollmentProgress(searchParams?.course, { expiringSoon });

  return (
    <EnrollmentProgressList
      title="Enrollment Records"
      description={
        expiringSoon
          ? "Active enrollments with access ending within 14 days. Open Student record to extend access."
          : "Learner progress for every course. Open a learner for steps, or Student record to extend access."
      }
      basePath="/admin/enrollments"
      studentRecordBasePath="/admin/students"
      courses={progress.courses}
      rows={progress.rows}
      selectedCourseId={progress.selectedCourseId}
      showBilling={true}
      expiringSoon={progress.expiringSoon}
    />
  );
}
