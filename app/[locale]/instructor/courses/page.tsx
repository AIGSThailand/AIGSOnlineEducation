import { AdminFilterBar } from "@/components/admin/filter-bar";
import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { PublicLinkButton } from "@/components/public/public-button";
import { requireCourseBuilderAccess } from "@/features/courses/permissions";
import { getCourseListForInstructor } from "@/features/courses/queries";
import { CourseListTable } from "@/components/courses/builder/course-list-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";

interface InstructorCoursesPageProps {
  searchParams: {
    q?: string;
    status?: string;
  };
}

export default async function InstructorCoursesPage({ searchParams }: InstructorCoursesPageProps) {
  const user = await requireCourseBuilderAccess("instructor");

  const status =
    searchParams.status === "draft" ||
    searchParams.status === "published" ||
    searchParams.status === "archived"
      ? searchParams.status
      : "all";

  const courses = await getCourseListForInstructor(user.id, {
    search: searchParams.q,
    status,
  });

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="My Teaching Courses"
        description="Courses assigned to you for content management and grading"
        actions={<PublicLinkButton href="/instructor/courses/new">+ New Course</PublicLinkButton>}
      />

      <AdminFilterBar className="lg:grid-cols-3">
        <div>
          <Label htmlFor="search">Search</Label>
          <Input
            id="search"
            name="q"
            defaultValue={searchParams.q || ""}
            placeholder="Course title…"
          />
        </div>
        <div>
          <Label htmlFor="status">Status</Label>
          <Select id="status" name="status" defaultValue={status}>
            <option value="all">All statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </Select>
        </div>
        <div className="flex items-end">
          <Button type="submit" variant="secondary" className="w-full">
            Apply filters
          </Button>
        </div>
      </AdminFilterBar>

      <CourseListTable
        courses={courses}
        portal="instructor"
        hasFilters={Boolean(searchParams.q?.trim() || status !== "all")}
      />
    </div>
  );
}
