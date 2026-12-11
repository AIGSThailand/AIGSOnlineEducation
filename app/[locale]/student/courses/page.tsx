import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/permissions";
import { getCourseResumeCta } from "@/features/player/resume";
import { CourseCard } from "@/components/courses/course-card";
import { Card } from "@/components/ui/card";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLinkButton } from "@/components/public/public-button";
import { PortalPageHeader } from "@/components/layout/portal-page-header";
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
    const expiredByDate = !!row.expires_at && new Date(row.expires_at).getTime() <= now;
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
        ).filter((entry): entry is readonly [string, NonNullable<(typeof entry)[1]>] => !!entry[1])
      : []
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PortalPageHeader
        title={t("myLearningTitle")}
        description={t("myLearningSubtitle")}
        actions={
          active.length > 0 ? (
            <PublicLinkButton href="/courses" variant="secondary">
              {t("exploreNewCourses")}
            </PublicLinkButton>
          ) : null
        }
      />

      {active.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">{t("activeCourses")}</h2>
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
                  continueLabel={
                    resume
                      ? t(
                          resume.finished
                            ? "reviewCourse"
                            : resume.completed
                              ? "continueLearning"
                              : "startLearning"
                        )
                      : undefined
                  }
                  progressPercent={resume?.percent}
                />
              );
            })}
          </div>
        </section>
      ) : (
        <Card className="py-10 text-center">
          <h2 className="mb-2 text-lg font-semibold">{t("noActiveCourses")}</h2>
          <p className="mb-4 text-sm text-[var(--text-secondary)]">{t("emptyCoursesHint")}</p>
          <PublicLinkButton href="/courses">{t("exploreCatalogCta")}</PublicLinkButton>
        </Card>
      )}

      {inactive.length > 0 ? (
        <section className="space-y-4">
          <h2 className="text-lg font-semibold text-[var(--text-primary)]">
            {t("pastEnrollments")}
          </h2>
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
