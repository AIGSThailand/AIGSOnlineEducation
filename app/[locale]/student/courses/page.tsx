import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/permissions";
import { getCourseResumeCta } from "@/features/player/resume";
import { CourseCard } from "@/components/courses/course-card";
import { Card, CardTitle } from "@/components/ui/card";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import type { CourseWithInstructors } from "@/types/lms.types";

export default async function StudentCoursesPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("Student");
  const user = await getCurrentUser();
  const supabase = await createClient();

  const { data: enrollments } = await supabase
    .from("enrollments")
    .select(
      `
      id,
      status,
      expires_at,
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
    .eq("student_id", user?.id || "")
    .in("status", ["active", "completed", "expired"]);

  interface StudentEnrollmentItem {
    id: string;
    status: string;
    expires_at: string | null;
    course: CourseWithInstructors | CourseWithInstructors[] | null;
  }

  const enrollmentList = (enrollments as unknown as StudentEnrollmentItem[] | null) || [];
  const now = Date.now();

  type CourseEntry = {
    course: CourseWithInstructors;
    badge: "active" | "expired" | "completed";
  };

  const active: CourseEntry[] = [];
  const inactive: CourseEntry[] = [];

  for (const row of enrollmentList) {
    const course = Array.isArray(row.course) ? row.course[0] : row.course;
    if (!course) continue;
    const expiredByDate =
      !!row.expires_at && new Date(row.expires_at).getTime() <= now;
    const badge: CourseEntry["badge"] =
      row.status === "completed"
        ? "completed"
        : row.status === "expired" || expiredByDate
          ? "expired"
          : "active";
    const entry = { course, badge };
    if (badge === "active") active.push(entry);
    else inactive.push(entry);
  }

  const courseResumeById = new Map(
    user
      ? (
          await Promise.all(
            active.map(async ({ course }) => {
              const cta = await getCourseResumeCta(course.id, user.id);
              return [course.id, cta] as const;
            })
          )
        ).filter((entry): entry is readonly [string, NonNullable<typeof entry[1]>] => !!entry[1])
      : []
  );

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t("myLearningTitle")}</h1>
          <p className="text-sm text-slate-500">{t("myLearningSubtitle")}</p>
        </div>
        <Link href="/courses">
          <Button variant="outline">{t("exploreNewCourses")}</Button>
        </Link>
      </div>

      {active.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">{t("activeCourses")}</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {active.map(({ course, badge }) => {
              const resume = courseResumeById.get(course.id);
              return (
                <CourseCard
                  key={course.id}
                  course={course}
                  isEnrolled
                  enrollmentBadge={badge}
                  continueHref={resume?.href}
                  continueLabel={resume?.label}
                  progressPercent={resume?.percent}
                />
              );
            })}
          </div>
        </section>
      ) : (
        <Card className="py-12 text-center">
          <CardTitle className="mb-2">{t("noActiveCourses")}</CardTitle>
          <p className="mb-6 text-sm text-slate-500">
            {t("emptyCoursesHint")}
          </p>
          <Link href="/courses">
            <Button>{t("exploreCatalogCta")}</Button>
          </Link>
        </Card>
      )}

      {inactive.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">{t("pastEnrollments")}</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {inactive.map(({ course, badge }) => (
              <CourseCard
                key={`${course.id}-${badge}`}
                course={course}
                isEnrolled
                enrollmentBadge={badge}
                continueHref={`/courses/${course.id}`}
                continueLabel={t("viewCourse")}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
