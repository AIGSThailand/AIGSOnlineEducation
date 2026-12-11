import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { requireCourseBuilderAccess } from "@/features/courses/permissions";
import { getInstructorOptions } from "@/features/courses/queries";
import { NewCourseForm } from "@/components/courses/builder/new-course-form";

export default async function AdminNewCoursePage() {
  await requireCourseBuilderAccess("admin");
  const instructors = await getInstructorOptions();

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Create new course"
        description="Enter basic information to create a draft. You will be redirected to the Course Builder."
        backHref="/admin/courses"
        backLabel="Back to courses"
      />
      <NewCourseForm portal="admin" instructors={instructors} isAdmin />
    </div>
  );
}
