import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/permissions";
import { fulfillCheckoutSessionForUser } from "@/lib/stripe/enroll-from-checkout";
import { listActiveAnnouncements } from "@/features/announcements/queries";
import { countMyEarnedCertificates } from "@/features/certificates/queries";
import { listUnpaidOrdersForUser } from "@/features/orders/queries";
import { getCourseResumeCta } from "@/features/player/resume";
import { AnnouncementsFeed } from "@/components/announcements/announcements-feed";
import { UnpaidOrdersCallout } from "@/components/orders/unpaid-orders-callout";
import { StatCard } from "@/components/dashboard/stat-card";
import { Card, CardTitle } from "@/components/ui/card";
import { ResumeLearning } from "@/components/dashboard/resume-learning";
import { CourseCard } from "@/components/courses/course-card";
import { BookOpen, CheckCircle, Award } from "lucide-react";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import type { CourseWithInstructors } from "@/types/lms.types";

interface StudentDashboardPageProps {
  params: { locale: string };
  searchParams?: {
    session_id?: string;
    success?: string;
    checkout?: string;
  };
}

export default async function StudentDashboardPage({
  params,
  searchParams,
}: StudentDashboardPageProps) {
  setRequestLocale(params.locale);
  const t = await getTranslations("Student");
  const tPublic = await getTranslations("Public");
  const user = await getCurrentUser();
  const supabase = await createClient();

  let checkoutMessage: { tone: "success" | "error"; text: string } | null = null;
  if (user && searchParams?.session_id) {
    const fulfilled = await fulfillCheckoutSessionForUser(searchParams.session_id, user.id);
    if (fulfilled.ok) {
      checkoutMessage = {
        tone: "success",
        text:
          fulfilled.kind === "group"
            ? `Payment confirmed — you are enrolled in ${fulfilled.enrolled} course(s) from this bundle. Open a course below to start learning.`
            : "Payment confirmed — you are enrolled. Open the course below to start learning.",
      };
    } else {
      checkoutMessage = {
        tone: "error",
        text: `Payment was received, but enrollment could not be confirmed yet (${fulfilled.error}). Refresh this page or contact support if access stays locked.`,
      };
      console.error("[Student dashboard checkout fulfill]", fulfilled.error);
    }
  } else if (searchParams?.success === "1" || searchParams?.checkout === "success") {
    checkoutMessage = {
      tone: "success",
      text: "Payment received. Your enrollment should appear below — open a course to start learning.",
    };
  }

  // Fetch active enrollments with course details
  const { data: enrollments } = await supabase
    .from("enrollments")
    .select(
      `
      id,
      status,
      enrolled_at,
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
    .eq("status", "active");

  const now = Date.now();
  type EnrollmentRow = {
    id: string;
    status: string;
    enrolled_at: string;
    expires_at: string | null;
    course: CourseWithInstructors | CourseWithInstructors[] | null;
  };
  const rawList = (enrollments as unknown as EnrollmentRow[] | null) || [];
  const activeEnrollments = rawList.filter(
    (e) => !e.expires_at || new Date(e.expires_at).getTime() > now
  );

  const activeCourses: CourseWithInstructors[] = activeEnrollments
    .map((e) => (Array.isArray(e.course) ? e.course[0] : e.course))
    .filter((c): c is CourseWithInstructors => !!c);

  const announcements = await listActiveAnnouncements(5);
  const certificateCount = user?.id ? await countMyEarnedCertificates(user.id) : 0;
  const unpaidOrders = user?.id ? await listUnpaidOrdersForUser(user.id, 5) : [];

  const courseResumeById = new Map(
    user
      ? (
          await Promise.all(
            activeCourses.map(async (course) => {
              const cta = await getCourseResumeCta(course.id, user.id);
              return [course.id, cta] as const;
            })
          )
        ).filter((entry): entry is readonly [string, NonNullable<typeof entry[1]>] => !!entry[1])
      : []
  );

  const completedStepsCount = Array.from(courseResumeById.values()).reduce(
    (sum, cta) => sum + cta.completed,
    0
  );

  // Prefer most recent incomplete activity; fall back to highest incomplete %, then any active course.
  const { data: recentRows } =
    activeCourses.length && user
      ? await supabase
          .from("step_progress")
          .select("course_id, updated_at")
          .eq("student_id", user.id)
          .in(
            "course_id",
            activeCourses.map((course) => course.id)
          )
          .order("updated_at", { ascending: false })
          .limit(20)
      : { data: null as { course_id: string; updated_at: string }[] | null };

  const incompleteCourseIds = activeCourses
    .filter((course) => {
      const cta = courseResumeById.get(course.id);
      return cta && !cta.finished;
    })
    .map((course) => course.id);

  const recentIncomplete = (recentRows || []).find((row) =>
    incompleteCourseIds.includes(row.course_id)
  );

  const highestIncomplete = incompleteCourseIds
    .map((id) => ({ id, percent: courseResumeById.get(id)?.percent ?? 0 }))
    .sort((a, b) => b.percent - a.percent)[0];

  const resumeCourseId =
    recentIncomplete?.course_id ||
    highestIncomplete?.id ||
    activeCourses.find((c) => courseResumeById.has(c.id))?.id ||
    activeCourses[0]?.id;

  return (
    <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-brand-700">
            {t("learningSpace")}
          </p>
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{t("dashboardTitle")}</h1>
          <p className="mt-2 text-sm text-slate-500">
            {t("dashboardSubtitle")}
          </p>
        </div>
        <Link href="/courses">
          <Button variant="outline">{tPublic("browseCatalog")}</Button>
        </Link>
      </div>

      {checkoutMessage ? (
        <div
          className={
            checkoutMessage.tone === "success"
              ? "rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              : "rounded-sm border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950"
          }
          role="status"
        >
          {checkoutMessage.text}
        </div>
      ) : null}

      <UnpaidOrdersCallout orders={unpaidOrders} />

      {resumeCourseId && user && <ResumeLearning courseId={resumeCourseId} studentId={user.id} />}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title={t("enrolledCourses")}
          value={activeCourses.length}
          description={t("activeLearningPaths")}
          icon={BookOpen}
        />
        <StatCard
          title={t("learningSteps")}
          value={completedStepsCount}
          description={t("stepsCompleted")}
          icon={CheckCircle}
        />
        <StatCard
          title={t("certificates")}
          value={certificateCount}
          description={t("earnedCredentials")}
          icon={Award}
        />
      </div>

      <div>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold text-slate-900">{t("yourCourses")}</h2>
          <Link
            href="/student/courses"
            className="text-sm font-semibold text-brand-600 hover:text-brand-500"
          >
            {t("viewAllCourses")}
          </Link>
        </div>

        {activeCourses.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {activeCourses.map((course) => {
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
          <Card className="py-10 text-center">
            <CardTitle className="mb-2">{t("noActiveEnrollments")}</CardTitle>
            <p className="mb-6 text-sm text-slate-500">
              {t("emptyDashboardHint")}
            </p>
            <Link href="/courses">
              <Button>{t("browseAllCourses")}</Button>
            </Link>
          </Card>
        )}
      </div>
      <AnnouncementsFeed
        items={announcements}
        listHref="/student/announcements"
        detailBaseHref="/student/announcements"
      />
    </div>
  );
}
