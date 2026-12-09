"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/permissions";
import { getCourseResumeCta } from "@/features/player/resume";
import type { ActionResult } from "@/features/courses/types";

type SelfEnrollResult = ActionResult<{ redirectUrl: string }>;

/**
 * Student self-enroll for free/open courses (no Stripe).
 * Uses admin client after auth checks — RLS only allows staff to write enrollments.
 */
export async function selfEnrollInCourseAction(courseId: string): Promise<SelfEnrollResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "Sign in to enroll." };
  }

  const supabase = await createClient();
  const { data: course, error: courseError } = await supabase
    .from("courses")
    .select(
      "id, status, access_type, stripe_price_id, access_expiration_enabled, access_period_days"
    )
    .eq("id", courseId)
    .maybeSingle<{
      id: string;
      status: string;
      access_type: string;
      stripe_price_id: string | null;
      access_expiration_enabled: boolean;
      access_period_days: number | null;
    }>();

  if (courseError || !course) {
    return { success: false, error: "Course not found." };
  }

  if (course.status !== "published") {
    return { success: false, error: "This course is not available for enrollment." };
  }

  const freeOpen = course.access_type === "open";
  const freeEnrollmentRequired =
    course.access_type === "enrollment_required" && !course.stripe_price_id;

  if (!freeOpen && !freeEnrollmentRequired) {
    return {
      success: false,
      error: "This course requires purchase or an invitation to enroll.",
    };
  }

  if (course.access_type === "private" || course.access_type === "paid") {
    if (course.access_type === "paid" && course.stripe_price_id) {
      return { success: false, error: "Use checkout to enroll in this paid course." };
    }
  }

  const enrolledAt = new Date();
  let expiresAt: string | null = null;
  if (
    course.access_expiration_enabled &&
    course.access_period_days &&
    course.access_period_days > 0
  ) {
    const end = new Date(enrolledAt.getTime());
    end.setUTCDate(end.getUTCDate() + course.access_period_days);
    expiresAt = end.toISOString();
  }

  const admin = createAdminClient();
  const { error: enrollError } = await admin.from("enrollments").upsert(
    {
      student_id: user.id,
      course_id: courseId,
      status: "active",
      enrollment_source: "manual",
      source_reference: "self_enroll",
      enrolled_at: enrolledAt.toISOString(),
      expires_at: expiresAt,
    } as never,
    { onConflict: "student_id,course_id" }
  );

  if (enrollError) {
    return { success: false, error: enrollError.message };
  }

  revalidatePath(`/courses/${courseId}`);
  revalidatePath("/student/dashboard");
  revalidatePath("/student/courses");
  revalidatePath("/courses");

  const resume = await getCourseResumeCta(courseId, user.id);
  const redirectUrl =
    resume?.href ||
    `/courses/${courseId}`;

  return { success: true, data: { redirectUrl } };
}
