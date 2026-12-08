import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/permissions";
import { getCourseResumeCta } from "@/features/player/resume";
import { CourseCard } from "@/components/courses/course-card";
import { Card, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { CourseWithInstructors } from "@/types/lms.types";

export default async function StudentCoursesPage() {
  const user = await getCurrentUser();
  const supabase = await createClient();

  const { data: enrollments } = await supabase
    .from("enrollments")
    .select(
      `
      id,
      status,
      course:courses(
        id,
        title,
        slug,
        description,
        status,
        thumbnail_url,
        wordpress_course_id,
        created_at,
        updated_at
      )
    `
    )
    .eq("student_id", user?.id || "");

  interface StudentEnrollmentItem {
    id: string;
    status: string;
    course: CourseWithInstructors | CourseWithInstructors[] | null;
  }

  const enrollmentList = (enrollments as unknown as StudentEnrollmentItem[] | null) || [];

  const courses: CourseWithInstructors[] = enrollmentList
    .map((e) => (Array.isArray(e.course) ? e.course[0] : e.course))
    .filter((c): c is CourseWithInstructors => !!c);

  const courseResumeById = new Map(
    user
      ? (
          await Promise.all(
            courses.map(async (course) => {
              const cta = await getCourseResumeCta(course.id, user.id);
              return [course.id, cta] as const;
            })
          )
        ).filter((entry): entry is readonly [string, NonNullable<typeof entry[1]>] => !!entry[1])
      : []
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Enrolled Courses</h1>
          <p className="text-sm text-slate-500">Access your curriculum and video lessons</p>
        </div>
        <Link href="/courses">
          <Button variant="outline">Explore New Courses</Button>
        </Link>
      </div>

      {courses.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => {
            const resume = courseResumeById.get(course.id);
            return (
              <CourseCard
                key={course.id}
                course={course}
                isEnrolled
                continueHref={resume?.href}
                continueLabel={resume?.label}
                progressPercent={resume?.percent}
              />
            );
          })}
        </div>
      ) : (
        <Card className="py-12 text-center">
          <CardTitle className="mb-2">You have not enrolled in any courses yet</CardTitle>
          <p className="mb-6 text-sm text-slate-500">
            Explore gemstone identification, grading, and gemological practice.
          </p>
          <Link href="/courses">
            <Button>Explore Course Catalog</Button>
          </Link>
        </Card>
      )}
    </div>
  );
}
