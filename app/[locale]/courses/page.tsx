import { getPublicPriceDetails } from "@/lib/stripe/public-price";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/permissions";
import { listOwnedGroupIdsForUser, listPublicBundlesForCatalog } from "@/features/groups/queries";
import { getCourseResumeCta } from "@/features/player/resume";
import { PublicCatalog } from "@/components/courses/public-catalog";
import { SectionHeader } from "@/components/public/section-header";
import type { Database } from "@/types/database.types";

/** Always fetch fresh catalog (archived bundles must disappear immediately after admin save). */
export const dynamic = "force-dynamic";

export default async function CourseCatalogPage({
  searchParams,
}: {
  searchParams?: { q?: string; kind?: string; sort?: string };
}) {
  const supabase = await createClient();
  const user = await getCurrentUser();

  const [{ data: courses, error }, bundles] = await Promise.all([
    supabase
      .from("courses")
      .select(
        `
      id,
      title,
      slug,
      description,
      excerpt,
      status,
      thumbnail_url,
      access_type,
      stripe_price_id,
      wordpress_course_id,
      created_at,
      updated_at
    `
      )
      .eq("status", "published")
      .order("created_at", { ascending: false }),
    listPublicBundlesForCatalog(),
  ]);

  let enrolledCourseIds: string[] = [];
  let ownedBundleIds: string[] = [];
  if (user) {
    const [{ data: enrollments }, owned] = await Promise.all([
      supabase
        .from("enrollments")
        .select("course_id, expires_at")
        .eq("student_id", user.id)
        .eq("status", "active"),
      listOwnedGroupIdsForUser(user.id),
    ]);

    const now = Date.now();
    const rawEnrollments =
      (enrollments as unknown as { course_id: string; expires_at: string | null }[] | null) || [];
    enrolledCourseIds = rawEnrollments
      .filter((e) => !e.expires_at || new Date(e.expires_at).getTime() > now)
      .map((e) => e.course_id);
    ownedBundleIds = owned;
  }

  type CourseRow = Database["public"]["Tables"]["courses"]["Row"];
  const courseList = (courses as CourseRow[] | null) || [];

  const pricedCourses = await Promise.all(
    courseList.map(async (course) => {
      const details = await getPublicPriceDetails(course.stripe_price_id);
      return {
        ...course,
        price: details?.formatted ?? null,
        priceAmount: details?.options[0]?.unitAmount ?? null,
      };
    })
  );
  const pricedBundles = await Promise.all(
    bundles.map(async (bundle) => {
      const details = await getPublicPriceDetails(bundle.stripePriceId);
      return {
        ...bundle,
        price: details?.formatted ?? null,
      };
    })
  );

  const resumeByCourseId: Record<string, { href: string; label: string; percent: number }> = {};
  if (user && enrolledCourseIds.length > 0) {
    const resumes = await Promise.all(
      enrolledCourseIds.map(async (courseId) => {
        const cta = await getCourseResumeCta(courseId, user.id);
        return cta ? ([courseId, cta] as const) : null;
      })
    );
    for (const entry of resumes) {
      if (!entry) continue;
      const [courseId, cta] = entry;
      resumeByCourseId[courseId] = {
        href: cta.href,
        label: cta.label,
        percent: cta.percent,
      };
    }
  }

  return (
    <div className="public-container py-10 sm:py-14">
      <SectionHeader
        align="center"
        title="Explore AIGS online courses"
        description="Discover courses in gemology, grading, and jewelry."
        headingLevel="h1"
      />
      {error ? (
        <div
          role="alert"
          className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-8"
        >
          <h2 className="text-lg font-semibold">We could not load the courses</h2>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">
            Please refresh the page to try again.
          </p>
        </div>
      ) : (
        <PublicCatalog
          courses={pricedCourses}
          bundles={pricedBundles}
          enrolledCourseIds={enrolledCourseIds}
          ownedBundleIds={ownedBundleIds}
          resumeByCourseId={resumeByCourseId}
          initialQuery={searchParams?.q || ""}
          initialKind={searchParams?.kind}
          initialSort={searchParams?.sort}
        />
      )}
    </div>
  );
}
