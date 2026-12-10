"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getClientEnv } from "@/lib/env/client";
import { canManageCourse } from "@/features/courses/permissions";
import { getCurrentUser } from "@/lib/auth/permissions";
import {
  canManageStudentRecords,
  requireStudentRecordsStaff,
} from "@/lib/auth/staff";
import type { ActionResult } from "@/features/courses/types";
import { writeAdminAuditEvent } from "@/features/users/audit";
import {
  extendStudentEnrollmentSchema,
  resendStudentInviteSchema,
} from "./schema";

function revalidateStudentPaths(studentId: string, courseId?: string) {
  revalidatePath(`/admin/students/${studentId}`);
  revalidatePath(`/instructor/students/record/${studentId}`);
  revalidatePath("/admin/enrollments");
  revalidatePath("/admin/dashboard");
  revalidatePath("/student/dashboard");
  if (courseId) {
    revalidatePath(`/admin/courses/${courseId}/edit`);
    revalidatePath(`/instructor/courses/${courseId}/edit`);
    revalidatePath(`/courses/${courseId}`);
  }
}

/**
 * Resend invite / confirmation email for a student who has not confirmed yet.
 * Requires a staff reason; writes admin_audit_events.
 */
export async function resendStudentInviteAction(
  input: unknown
): Promise<ActionResult> {
  const staff = await requireStudentRecordsStaff();
  const parsed = resendStudentInviteSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || "Invalid request." };
  }

  const { userId, reason } = parsed.data;
  const adminClient = createAdminClient();
  const { data: authData, error: authError } = await adminClient.auth.admin.getUserById(userId);

  if (authError || !authData.user?.email) {
    return { success: false, error: authError?.message || "User not found in Auth." };
  }

  if (authData.user.email_confirmed_at) {
    return {
      success: false,
      error: "This account is already confirmed. Use password reset instead if they cannot sign in.",
    };
  }

  const { NEXT_PUBLIC_APP_URL: origin } = getClientEnv();
  const supabase = await createClient();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email: authData.user.email,
    options: {
      emailRedirectTo: `${origin}/api/auth/callback`,
    },
  });

  if (error) {
    const { error: inviteError } = await adminClient.auth.admin.inviteUserByEmail(
      authData.user.email,
      {
        redirectTo: `${origin}/api/auth/callback`,
      }
    );
    if (inviteError) {
      return { success: false, error: error.message || inviteError.message };
    }
  }

  await writeAdminAuditEvent({
    actorId: staff.id,
    action: "student_invite_resent",
    targetUserId: userId,
    metadata: { email: authData.user.email, reason },
  });

  revalidateStudentPaths(userId);
  return { success: true };
}

/**
 * Extend or clear access for one enrollment from the Student Record.
 * Requires a reason; writes admin_audit_events.
 */
export async function extendStudentEnrollmentAction(
  input: unknown
): Promise<ActionResult<{ updated: number }>> {
  const parsed = extendStudentEnrollmentSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || "Invalid request." };
  }

  const { enrollmentId, studentId, expiresAt: expiresAtRaw, reason } = parsed.data;
  const actor = await getCurrentUser();
  if (!actor) return { success: false, error: "Unauthorized." };

  const supabase = await createClient();
  const { data: enrollment, error: loadError } = await supabase
    .from("enrollments")
    .select("id, course_id, student_id, expires_at, status")
    .eq("id", enrollmentId)
    .eq("student_id", studentId)
    .maybeSingle<{
      id: string;
      course_id: string;
      student_id: string;
      expires_at: string | null;
      status: string;
    }>();

  if (loadError) return { success: false, error: loadError.message };
  if (!enrollment) return { success: false, error: "Enrollment not found." };

  const allowed =
    canManageStudentRecords(actor) || (await canManageCourse(enrollment.course_id));
  if (!allowed) {
    return { success: false, error: "Unauthorized." };
  }

  let expiresAt: string | null = null;
  if (expiresAtRaw != null) {
    const when = new Date(expiresAtRaw);
    if (Number.isNaN(when.getTime())) {
      return { success: false, error: "Invalid expiration date." };
    }
    expiresAt = when.toISOString();
  }

  const previousExpiresAt = enrollment.expires_at;
  const nowIso = new Date().toISOString();
  const { data, error } = await supabase
    .from("enrollments")
    .update({
      expires_at: expiresAt,
      status: "active",
      updated_at: nowIso,
    } as never)
    .eq("id", enrollmentId)
    .in("status", ["active", "expired", "completed"])
    .select("id");

  if (error) return { success: false, error: error.message };
  const updated = data?.length ?? 0;
  if (updated === 0) {
    return { success: false, error: "Enrollment could not be updated." };
  }

  await writeAdminAuditEvent({
    actorId: actor.id,
    action: "enrollment_access_extended",
    targetUserId: studentId,
    metadata: {
      reason,
      enrollmentId,
      courseId: enrollment.course_id,
      previousExpiresAt,
      expiresAt,
    },
  });

  revalidateStudentPaths(studentId, enrollment.course_id);
  return { success: true, data: { updated } };
}
