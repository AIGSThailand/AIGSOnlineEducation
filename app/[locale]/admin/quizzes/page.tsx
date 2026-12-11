import { AdminFilterBar } from "@/components/admin/filter-bar";
import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { requireAdmin } from "@/features/courses/permissions";
import { listAdminCurriculumCourses, listAdminQuizzes } from "@/features/curriculum/admin-index";
import { CurriculumIndexList } from "@/components/admin/curriculum-index-list";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";

export default async function AdminQuizzesPage({
  searchParams,
}: {
  searchParams?: { course?: string };
}) {
  await requireAdmin();
  const courses = await listAdminCurriculumCourses();
  const selectedCourseId = courses.find((course) => course.id === searchParams?.course)?.id;
  const rows = await listAdminQuizzes(selectedCourseId);

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Quizzes"
        description="Every quiz placed in a course. Open one to edit questions in the course builder."
      />
      <AdminFilterBar className="flex flex-wrap items-end">
        <div className="w-full sm:w-80">
          <label
            htmlFor="quiz-course-filter"
            className="mb-1 block text-sm text-[var(--text-secondary)]"
          >
            Course
          </label>
          <Select id="quiz-course-filter" name="course" defaultValue={selectedCourseId ?? ""}>
            <option value="">All courses</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </Select>
        </div>
        <Button type="submit">Filter</Button>
      </AdminFilterBar>
      <CurriculumIndexList
        title="Quizzes"
        rows={rows}
        empty={
          selectedCourseId
            ? "No quizzes are in this course yet. Add a quiz from this course’s curriculum."
            : "No quizzes are in a course yet. Add a quiz from that course’s curriculum."
        }
      />
    </div>
  );
}
