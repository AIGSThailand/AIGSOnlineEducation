import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { requireCourseBuilderAccess } from "@/features/courses/permissions";
import { NewCourseForm } from "@/components/courses/builder/new-course-form";

export default async function InstructorNewCoursePage() {
  const user = await requireCourseBuilderAccess("instructor");

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Create new course"
        description="A draft course will be created and you will be assigned as the instructor."
        backHref="/instructor/courses"
        backLabel="Back to courses"
      />
      <NewCourseForm
        portal="instructor"
        instructors={[]}
        isAdmin={false}
        defaultInstructorId={user.id}
      />
    </div>
  );
}
