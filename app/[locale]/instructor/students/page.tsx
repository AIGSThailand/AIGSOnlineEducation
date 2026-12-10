import { EnrollmentProgressList } from "@/components/progress/enrollment-progress-list";
import { listEnrollmentProgress } from "@/features/progress/staff-queries";

export default async function InstructorStudentsPage({
  searchParams,
}: {
  searchParams?: { course?: string };
}) {
  const progress = await listEnrollmentProgress(searchParams?.course);

  return (
    <EnrollmentProgressList
      title="Enrolled Students"
      description="Progress for learners in your courses. Open a learner to see each lesson and quiz, or Student record for the hub."
      basePath="/instructor/students"
      studentRecordBasePath="/instructor/students/record"
      courses={progress.courses}
      rows={progress.rows}
      selectedCourseId={progress.selectedCourseId}
      showBilling={false}
    />
  );
}
