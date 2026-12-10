import { getPublicPriceDetails } from "@/lib/stripe/public-price";
import { CoursePrice } from "@/components/public/course-price";
import { CourseContentsNav } from "@/components/courses/course-contents-nav";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { getTranslations } from "next-intl/server";
import { createClient } from "@/lib/supabase/server";
import { createAnonymousClient } from "@/lib/supabase/anonymous";
import { canAccessCourse, getCurrentUser } from "@/lib/auth/permissions";
import { canManageCourse } from "@/features/courses/permissions";
import { getCourseSyllabus } from "@/features/courses/queries";
import {
  firstPreviewLessonId,
  formatStudyTimeMinutes,
  resolveOutcomes,
  resolveStudyTimeMinutes,
} from "@/features/courses/overview-meta";
import { getPublicPreviewIds } from "@/features/lessons/preview";
import { getCourseResumeCta } from "@/features/player/resume";
import { fulfillCheckoutSessionForUser } from "@/lib/stripe/enroll-from-checkout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BuyCourseButton } from "@/components/stripe/buy-course-button";
import { SelfEnrollButton } from "@/components/courses/self-enroll-button";
import { RichContent } from "@/components/courses/rich-content";
import { getCoursePlayerData } from "@/features/player/queries";
import { lockedStepKeys } from "@/features/player/build-player";
import { BookOpen, CheckCircle, Clock, GraduationCap, Lock, ChevronDown } from "lucide-react";
import type { Database } from "@/types/database.types";

type CourseRow = Database["public"]["Tables"]["courses"]["Row"];

const HERO_PRIMARY =
  "inline-flex h-12 min-h-11 w-full items-center justify-center rounded-sm bg-white px-6 text-base font-bold text-brand-700 hover:bg-white/95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-auto";
const HERO_SECONDARY =
  "inline-flex h-12 min-h-11 w-full items-center justify-center rounded-sm border border-white bg-transparent px-6 text-base font-bold text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white sm:w-auto";
const ASIDE_PRIMARY =
  "inline-flex h-12 w-full items-center justify-center rounded-sm bg-brand-600 px-6 text-base font-bold text-white shadow-none hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500";
const ASIDE_OUTLINE =
  "inline-flex h-12 w-full items-center justify-center rounded-sm border border-[var(--border-strong)] bg-white px-6 text-base font-bold text-[var(--text-primary)] shadow-none hover:bg-[var(--surface-muted)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500";

interface CourseDetailPageProps {
  audience?: "visitor";
  params: {
    courseId: string;
  };
  searchParams?: {
    preview?: string;
    checkout?: string;
    session_id?: string;
  };
}

export default async function CourseDetailPage({
  params,
  searchParams,
  audience,
}: CourseDetailPageProps) {
  const { courseId } = params;
  const visitorReview = audience === "visitor";
  const t = await getTranslations("CourseOverview");
  const supabase = visitorReview ? createAnonymousClient() : await createClient();
  const user = visitorReview ? null : await getCurrentUser();

  let checkoutMessage: { tone: "success" | "error"; text: string } | null = null;
  if (user && searchParams?.session_id) {
    const fulfilled = await fulfillCheckoutSessionForUser(searchParams.session_id, user.id);
    if (fulfilled.ok) {
      checkoutMessage = {
        tone: "success",
        text:
          fulfilled.kind === "group"
            ? `Payment confirmed — you are enrolled in ${fulfilled.enrolled} course(s) from this bundle.`
            : "Payment confirmed — you are enrolled in this course.",
      };
    } else if (searchParams.checkout === "success") {
      checkoutMessage = {
        tone: "error",
        text: `Payment received, but enrollment could not be confirmed yet (${fulfilled.error}). Refresh this page or contact support if access stays locked.`,
      };
      console.error("[Course checkout fulfill]", fulfilled.error);
    }
  }

  const { data: course } = await supabase
    .from("courses")
    .select("*")
    .eq("id", courseId)
    .maybeSingle<CourseRow>();

  if (!course && visitorReview)
    return (
      <p className="mx-auto max-w-3xl p-8">
        Visitor review: this course is not available to anonymous visitors. Publish it before
        reviewing the public page.
      </p>
    );
  if (!course) {
    notFound();
  }

  // Narrow for nested CTA render helpers (TS does not keep control-flow narrowing in closures).
  const courseRow: CourseRow = course;

  const priceDetails = await getPublicPriceDetails(courseRow.stripe_price_id);
  const price = priceDetails?.formatted ?? null;
  const syllabus = await getCourseSyllabus(courseId, supabase);
  const previewLessonIds = new Set(await getPublicPreviewIds(courseId, supabase));
  const { modules, lessonCount, firstLessonId, lessonDurations } = syllabus;

  let isEnrolled = false;
  if (user) {
    const { data: enrollment } = await supabase
      .from("enrollments")
      .select("status, expires_at")
      .eq("course_id", courseId)
      .eq("student_id", user.id)
      .eq("status", "active")
      .maybeSingle<{ status: string; expires_at: string | null }>();

    isEnrolled = !!(
      enrollment &&
      (!enrollment.expires_at || new Date(enrollment.expires_at).getTime() > Date.now())
    );
  }

  const canManage = !visitorReview && (await canManageCourse(courseId));
  const isPreview = searchParams?.preview === "1" && canManage;
  // Admins / assigned instructors / group members unlock via canAccessCourse —
  // enrollment is only required for regular students.
  const hasContentAccess =
    !visitorReview && (isEnrolled || (await canAccessCourse(courseId)) || isPreview);
  const role = user?.profile?.role;
  const accessAsStaff = hasContentAccess && !isEnrolled && (role === "admin" || canManage);
  const resumeCta =
    isEnrolled && user ? await getCourseResumeCta(courseId, user.id) : null;
  const primaryLearnHref =
    resumeCta?.href ||
    (firstLessonId ? `/courses/${courseId}/lessons/${firstLessonId}` : null);
  const primaryLearnLabel = isEnrolled
    ? resumeCta?.label || t("startLearning")
    : accessAsStaff
      ? t("openAsStaff")
      : t("startLearning");

  const canSelfEnroll =
    !!user &&
    !isEnrolled &&
    !visitorReview &&
    courseRow.status === "published" &&
    (courseRow.access_type === "open" ||
      (courseRow.access_type === "enrollment_required" && !courseRow.stripe_price_id));

  /** Lesson IDs locked by linear progression for enrolled learners. */
  const lockedLessonIds = new Set<string>();
  if (isEnrolled && user && courseRow.progression_type === "linear") {
    const player = await getCoursePlayerData(courseId, user.id);
    if (player) {
      const locked = lockedStepKeys(
        player.flatSteps,
        new Set(player.completedKeys),
        true,
        canManage
      );
      for (const step of player.flatSteps) {
        if (step.kind === "lesson" && locked.has(step.key)) {
          lockedLessonIds.add(step.contentId);
        }
      }
    }
  }

  const visitorQs = visitorReview ? "?audience=visitor" : "";
  const lessonHref = (lessonId: string) =>
    `/courses/${courseId}/lessons/${lessonId}${visitorQs}`;

  const previewLesson = firstPreviewLessonId(modules, previewLessonIds);
  const previewHref = previewLesson ? lessonHref(previewLesson.id) : null;
  const preferPreviewCta = !hasContentAccess && !!previewHref;

  const outcomes = resolveOutcomes(courseRow.learning_outcomes, courseRow.description);
  const heroOutcomes = outcomes.slice(0, 3);
  const hasMoreOutcomes = outcomes.length > 3;

  const studyMinutes = resolveStudyTimeMinutes(courseRow.study_time_minutes, lessonDurations);
  const studyParts = formatStudyTimeMinutes(studyMinutes);
  const studyTimeLabel = studyParts?.hours
    ? t("studyTimeHours", { hours: studyParts.hours })
    : studyParts?.minutes
      ? t("studyTimeMinutes", { minutes: studyParts.minutes })
      : null;

  const levelLabel = courseRow.level?.trim() || null;
  const sectionsLessonsLabel =
    modules.length > 0 || lessonCount > 0
      ? t("sectionsLessons", { sections: modules.length, lessons: lessonCount })
      : null;

  const signInLabel =
    courseRow.access_type === "open" || !courseRow.stripe_price_id
      ? t("signInToStart")
      : t("signInToEnroll");
  const enrollLabel = price ? `${t("enrollNow")} · ${price}` : t("enrollNow");

  function enrollNotOpenMessage() {
    return (
      <p className="rounded-sm border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Enrollment is not open for this course yet. Please check back soon or contact support.
      </p>
    );
  }

  function renderEnrollControl(surface: "hero" | "aside") {
    const selfEnrollClass =
      surface === "hero"
        ? preferPreviewCta
          ? HERO_SECONDARY
          : HERO_PRIMARY
        : preferPreviewCta
          ? ASIDE_OUTLINE
          : "w-full rounded-sm font-bold shadow-none";
    const buyClass =
      surface === "hero"
        ? preferPreviewCta
          ? HERO_SECONDARY
          : HERO_PRIMARY
        : preferPreviewCta
          ? ASIDE_OUTLINE
          : "w-full rounded-sm font-bold shadow-none";
    const buyVariant = surface === "hero" ? "ghost" : preferPreviewCta ? "outline" : "primary";
    const linkClass =
      surface === "hero"
        ? preferPreviewCta
          ? HERO_SECONDARY
          : HERO_PRIMARY
        : preferPreviewCta
          ? ASIDE_OUTLINE
          : ASIDE_PRIMARY;

    if (canSelfEnroll) {
      return (
        <SelfEnrollButton
          courseId={courseRow.id}
          label="Start learning — free"
          className={selfEnrollClass}
        />
      );
    }
    if (user && courseRow.stripe_price_id) {
      return (
        <BuyCourseButton
          courseId={courseRow.id}
          courseTitle={courseRow.title}
          priceId={courseRow.stripe_price_id}
          currency={priceDetails?.currency}
          currencies={priceDetails?.options}
          label={surface === "hero" ? enrollLabel : t("enrollNow")}
          className={buyClass}
          variant={buyVariant}
        />
      );
    }
    if (user) {
      return enrollNotOpenMessage();
    }
    return (
      <Link
        href={`/login?redirect=${encodeURIComponent(`/courses/${courseId}`)}`}
        className={linkClass}
      >
        {signInLabel}
      </Link>
    );
  }

  function renderAccessCtas(surface: "hero" | "aside") {
    const primaryClass = surface === "hero" ? HERO_PRIMARY : ASIDE_PRIMARY;
    const outlineClass = surface === "hero" ? HERO_SECONDARY : ASIDE_OUTLINE;

    if (hasContentAccess && primaryLearnHref) {
      return (
        <div className="space-y-2">
          <Link href={primaryLearnHref} className={`${primaryClass} w-full`}>
            {primaryLearnLabel}
          </Link>
          {isEnrolled && resumeCta?.nextTitle ? (
            <p
              className={
                surface === "hero"
                  ? "text-center text-xs text-white/80"
                  : "text-center text-xs text-slate-500"
              }
            >
              Up next: {resumeCta.nextTitle}
              {resumeCta.percent > 0 ? ` · ${resumeCta.percent}% complete` : ""}
            </p>
          ) : null}
        </div>
      );
    }
    if (hasContentAccess && canManage) {
      return (
        <Link href={`/admin/courses/${courseId}/edit`} className={`${outlineClass} w-full`}>
          Open course builder
        </Link>
      );
    }
    if (preferPreviewCta && previewHref) {
      return (
        <div className={`flex flex-col gap-3 ${surface === "hero" ? "sm:flex-row sm:flex-wrap" : ""}`}>
          <Link href={previewHref} className={`${primaryClass} ${surface === "aside" ? "w-full" : ""}`}>
            {t("tryFreeLesson")}
          </Link>
          <div className={surface === "aside" ? "w-full" : "min-w-0 flex-1 sm:min-w-[12rem]"}>
            {renderEnrollControl(surface)}
          </div>
        </div>
      );
    }
    return <div className="space-y-3">{renderEnrollControl(surface)}</div>;
  }

  return (
    <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-14">
      {visitorReview && (
        <p role="status" className="mb-6 rounded-sm border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Visitor content review — course and curriculum data use anonymous permissions. Your staff
          account remains signed in. Also use a private browser window to verify media permissions
          and sign-in behavior end to end.
        </p>
      )}
      <nav aria-label="Breadcrumb" className="mb-8 text-sm">
        <Link href="/courses" className="text-slate-500 hover:text-brand-700">
          {t("backToCourses")}
        </Link>
      </nav>
      {checkoutMessage ? (
        <div
          className={
            checkoutMessage.tone === "success"
              ? "mb-6 rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
              : "mb-6 rounded-sm border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          }
          role="status"
        >
          {checkoutMessage.text}
        </div>
      ) : null}
      {isPreview && (
        <div
          className="mb-6 rounded-sm border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
          role="status"
        >
          Preview mode — you are viewing this course as an authorized builder. Draft content is
          visible only to you.
        </div>
      )}
      <section className="border-l-4 border-brand-800 bg-brand-600 p-6 text-white sm:p-10">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-widest text-white/80">
            {t("eyebrow")}
          </span>
          {courseRow.status !== "published" && <Badge>{courseRow.status}</Badge>}
          {isEnrolled && <Badge variant="default">{t("activeEnrollment")}</Badge>}
          {accessAsStaff && <Badge variant="warning">{t("staffAccess")}</Badge>}
        </div>
        <h1 className="max-w-4xl font-display text-3xl font-bold leading-tight text-white sm:text-4xl">
          {courseRow.title}
        </h1>
        {courseRow.excerpt && (
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-white/90">{courseRow.excerpt}</p>
        )}

        {(levelLabel || studyTimeLabel || sectionsLessonsLabel) && (
          <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 border-t border-white/25 pt-5 text-sm text-white/90">
            {levelLabel ? (
              <span className="flex items-center gap-2">
                <GraduationCap className="h-4 w-4" aria-hidden />
                <span>
                  <span className="sr-only">{t("level")}: </span>
                  {levelLabel}
                </span>
              </span>
            ) : null}
            {studyTimeLabel ? (
              <span className="flex items-center gap-2">
                <Clock className="h-4 w-4" aria-hidden />
                <span>
                  <span className="sr-only">{t("studyTime")}: </span>
                  {studyTimeLabel}
                </span>
              </span>
            ) : null}
            {sectionsLessonsLabel ? (
              <span className="flex items-center gap-2">
                <BookOpen className="h-4 w-4" aria-hidden />
                {sectionsLessonsLabel}
              </span>
            ) : null}
          </div>
        )}

        {heroOutcomes.length > 0 ? (
          <div className="mt-6 max-w-3xl">
            <h2 className="text-lg font-semibold text-white">{t("whatYouWillLearn")}</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-white/90 sm:text-base">
              {heroOutcomes.map((outcome) => (
                <li key={outcome}>{outcome}</li>
              ))}
            </ul>
            {hasMoreOutcomes ? (
              <a
                href="#outcomes"
                className="mt-3 inline-block text-sm font-bold text-white underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
              >
                {t("seeAllOutcomes")}
              </a>
            ) : null}
          </div>
        ) : null}

        <div className="mt-7">{renderAccessCtas("hero")}</div>

        {modules.length > 0 ? (
          <div className="mt-8 border-t border-white/25 pt-5">
            <details className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-white [&::-webkit-details-marker]:hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white">
                <p className="m-0">
                  <strong>{t("insideTheCourse")}</strong>
                </p>
                <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden />
              </summary>
              <ul className="mt-4 space-y-2 text-sm text-white/90">
                {modules.slice(0, 3).map((module, mIdx) => (
                  <li key={module.id} className="flex items-baseline justify-between gap-4">
                    <span>
                      <span className="mr-2 text-xs text-white/70">
                        {String(mIdx + 1).padStart(2, "0")}
                      </span>
                      {module.title}
                    </span>
                    <span className="shrink-0 text-xs text-white/70">
                      {module.lessons.length}{" "}
                      {module.lessons.length === 1 ? "lesson" : "lessons"}
                    </span>
                  </li>
                ))}
              </ul>
            </details>
            {previewLesson && previewHref ? (
              <p className="mt-4 text-sm text-white/90">
                <Link
                  href={previewHref}
                  className="font-bold text-white underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
                >
                  {t("freePreviewLesson", { title: previewLesson.title })}
                </Link>
              </p>
            ) : null}
            <a
              href="#curriculum"
              className="mt-3 inline-block text-sm font-bold text-white underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              {t("viewFullCurriculum")}
            </a>
          </div>
        ) : null}
      </section>
      <div className="mt-8 grid grid-cols-1 items-start gap-6 lg:grid-cols-[200px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)_280px]">
        <CourseContentsNav
          modules={modules.map(({ id, title }) => ({ id, title }))}
          showOutcomes={outcomes.length > 0}
        />
        <div className="order-3 min-w-0 space-y-8 lg:order-none">
          {hasMoreOutcomes ? (
            <section
              id="outcomes"
              className="scroll-mt-24 rounded-sm border border-[var(--border)] bg-white p-5 sm:p-7"
            >
              <h2 className="text-2xl font-semibold text-slate-900">{t("whatYouWillLearn")}</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-base text-[var(--text-primary)]">
                {outcomes.map((outcome) => (
                  <li key={outcome}>{outcome}</li>
                ))}
              </ul>
            </section>
          ) : outcomes.length > 0 ? (
            <div id="outcomes" className="scroll-mt-24" aria-hidden />
          ) : null}

          <section
            id="overview"
            className="scroll-mt-24 rounded-sm border border-[var(--border)] bg-white p-5 sm:p-7"
          >
            <h2 className="text-2xl font-semibold text-slate-900">{t("about")}</h2>
            <RichContent
              html={courseRow.description}
              className="mt-4 text-base"
              fallback="No description provided."
            />
          </section>

          <section id="curriculum" className="scroll-mt-24 space-y-4">
            <h2 className="text-2xl font-semibold text-slate-900">{t("exploreCurriculum")}</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              See what’s inside. Select a section to browse its lessons.
              {isEnrolled && courseRow.progression_type === "linear"
                ? " This course unlocks lessons in order — finish each step before the next."
                : ""}
            </p>
            {modules.length > 0 ? (
              <div className="space-y-3">
                {modules.map((module, mIdx) => (
                  <details
                    key={module.id}
                    id={`module-${module.id}`}
                    open={mIdx === 0}
                    className="group rounded-sm border border-[var(--border)] bg-white"
                  >
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 [&::-webkit-details-marker]:hidden">
                      <span>
                        <span className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                          Section {mIdx + 1} · {module.lessons.length}{" "}
                          {module.lessons.length === 1 ? "lesson" : "lessons"}
                        </span>
                        <span className="font-semibold text-slate-900">{module.title}</span>
                      </span>
                      <ChevronDown className="h-5 w-5 shrink-0 text-brand-700 transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="space-y-2 px-5 pb-3">
                      {module.lessons.length === 0 ? (
                        <p className="text-xs text-slate-400">No lessons in this section yet.</p>
                      ) : (
                        module.lessons.map((lesson) => (
                          <div
                            key={lesson.id}
                            className="flex items-center justify-between gap-4 border-t border-[var(--border)] py-3 text-sm text-[var(--text-primary)]"
                          >
                            <div className="flex items-center space-x-2">
                              <BookOpen className="h-4 w-4 shrink-0 text-slate-400" />
                              <span>{lesson.title}</span>
                            </div>
                            {hasContentAccess && lockedLessonIds.has(lesson.id) ? (
                              <span
                                className="flex shrink-0 items-center gap-1 text-xs text-slate-500"
                                title="Complete previous steps to unlock"
                              >
                                <Lock className="h-3 w-3" />
                                Locked
                              </span>
                            ) : hasContentAccess || previewLessonIds.has(lesson.id) ? (
                              <Link
                                href={lessonHref(lesson.id)}
                                className="inline-flex min-h-9 shrink-0 items-center rounded-sm border border-[var(--border-strong)] bg-white px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                              >
                                {hasContentAccess
                                  ? resumeCta?.href?.includes(lesson.id)
                                    ? "Continue →"
                                    : "Open →"
                                  : t("freePreviewArrow")}
                              </Link>
                            ) : (
                              <span className="flex shrink-0 items-center gap-1 text-xs text-slate-500">
                                <Lock className="h-3 w-3" />
                                Locked
                              </span>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </details>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Curriculum modules are being scheduled.</p>
            )}
          </section>
        </div>

        <aside
          id="enrollment"
          className="order-2 scroll-mt-28 lg:order-none lg:col-start-2 xl:sticky xl:top-28 xl:col-start-auto"
        >
          <Card className="rounded-sm border-[var(--border)] bg-white p-5 shadow-none sm:p-6">
            {courseRow.thumbnail_url && (
              <div className="mb-4 aspect-video max-h-64 overflow-hidden border border-[var(--border)] bg-[var(--surface-muted)] lg:max-h-none">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={courseRow.thumbnail_url}
                  alt={courseRow.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="space-y-4">
              <h2 className="text-xl font-semibold text-slate-900">
                {hasContentAccess ? t("yourCourse") : t("startJourney")}
              </h2>
              <CoursePrice
                price={price}
                openAccess={courseRow.access_type === "open" && !courseRow.stripe_price_id}
              />
              {courseRow.access_expiration_enabled && courseRow.access_period_days ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  Access for {courseRow.access_period_days} days from enrollment
                </p>
              ) : null}
              <div className="space-y-2 text-sm text-slate-600">
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <BookOpen className="mr-2 h-4 w-4 text-slate-400" /> Modules
                  </span>
                  <span className="font-semibold text-slate-900">{modules.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Clock className="mr-2 h-4 w-4 text-slate-400" /> Total Lessons
                  </span>
                  <span className="font-semibold text-slate-900">{lessonCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center">
                    <CheckCircle className="mr-2 h-4 w-4 text-slate-400" /> Access
                  </span>
                  <span className="font-semibold text-slate-900">
                    {hasContentAccess ? (isEnrolled ? "Enrolled" : "Staff") : "Locked"}
                  </span>
                </div>
              </div>

              <div className="border-t border-[var(--border)] pt-4">{renderAccessCtas("aside")}</div>
              <p className="text-xs leading-relaxed text-slate-500">
                Review the course description for assessment requirements and access conditions.
              </p>
            </div>
          </Card>
        </aside>
      </div>
    </div>
  );
}
