import { createAdminClient } from "@/lib/supabase/admin";
import {
  ensureGroupMembership,
  materializeGroupCourseEnrollments,
} from "@/features/groups/materialize";
import { getGroupCourseIdsAdmin } from "@/features/groups/queries";
import { attachEnrollmentToOrder } from "@/features/orders/from-checkout";
import type { OfflinePaymentChannel, OrderRow } from "@/features/orders/types";

export type CreateOfflineOrderInput = {
  userId: string;
  courseId?: string | null;
  groupId?: string | null;
  currency: string;
  amountTotal: number;
  paymentChannel: OfflinePaymentChannel;
  paymentReference?: string | null;
  createdBy: string;
  stripePriceId?: string | null;
};

export type CreateOfflineOrderResult =
  | { ok: true; order: OrderRow }
  | { ok: false; error: string };

async function enrollCourseOffline(params: {
  userId: string;
  courseId: string;
  sourceReference: string;
}): Promise<{ ok: true; enrollmentId: string } | { ok: false; error: string }> {
  const admin = createAdminClient();
  const { data: existing } = await admin
    .from("enrollments")
    .select("id, status")
    .eq("student_id", params.userId)
    .eq("course_id", params.courseId)
    .maybeSingle<{ id: string; status: string }>();

  if (existing && existing.status === "active") {
    return {
      ok: false,
      error: "Student already has an active enrollment for this course.",
    };
  }

  const { data: courseAccess } = await admin
    .from("courses")
    .select("access_expiration_enabled, access_period_days")
    .eq("id", params.courseId)
    .maybeSingle<{
      access_expiration_enabled: boolean;
      access_period_days: number | null;
    }>();

  const enrolledAt = new Date();
  let expiresAt: string | null = null;
  if (
    courseAccess?.access_expiration_enabled &&
    courseAccess.access_period_days &&
    courseAccess.access_period_days > 0
  ) {
    const end = new Date(enrolledAt.getTime());
    end.setUTCDate(end.getUTCDate() + courseAccess.access_period_days);
    expiresAt = end.toISOString();
  }

  const { data: enrollment, error } = await admin
    .from("enrollments")
    .upsert(
      {
        student_id: params.userId,
        course_id: params.courseId,
        status: "active",
        enrollment_source: "admin",
        source_reference: params.sourceReference,
        enrolled_at: enrolledAt.toISOString(),
        expires_at: expiresAt,
      } as never,
      { onConflict: "student_id,course_id" }
    )
    .select("id")
    .maybeSingle<{ id: string }>();

  if (error || !enrollment) {
    return { ok: false, error: error?.message || "Failed to create enrollment." };
  }

  return { ok: true, enrollmentId: enrollment.id };
}

/**
 * Record a paid offline/reception order and grant access immediately.
 */
export async function createAndFulfillOfflineOrder(
  input: CreateOfflineOrderInput
): Promise<CreateOfflineOrderResult> {
  const courseId = input.courseId?.trim() || null;
  const groupId = input.groupId?.trim() || null;

  if (!courseId && !groupId) {
    return { ok: false, error: "Select a course or a bundle." };
  }
  if (courseId && groupId) {
    return { ok: false, error: "Choose either a course or a bundle, not both." };
  }

  const amountTotal = Math.round(input.amountTotal);
  if (!Number.isFinite(amountTotal) || amountTotal <= 0) {
    return { ok: false, error: "Amount must be greater than zero." };
  }

  const currency = input.currency.trim().toLowerCase();
  if (!/^[a-z]{3}$/.test(currency)) {
    return { ok: false, error: "Currency must be a 3-letter ISO code." };
  }

  const admin = createAdminClient();

  const { data: profile } = await admin
    .from("profiles")
    .select("id")
    .eq("id", input.userId)
    .maybeSingle<{ id: string }>();
  if (!profile) {
    return { ok: false, error: "Student account not found." };
  }

  if (courseId) {
    const { data: course } = await admin
      .from("courses")
      .select("id")
      .eq("id", courseId)
      .maybeSingle<{ id: string }>();
    if (!course) return { ok: false, error: "Course not found." };
  }

  if (groupId) {
    const courseIds = await getGroupCourseIdsAdmin(groupId);
    if (courseIds.length === 0) {
      return { ok: false, error: "This bundle has no courses attached." };
    }
    const { data: membership } = await admin
      .from("group_users")
      .select("user_id")
      .eq("group_id", groupId)
      .eq("user_id", input.userId)
      .maybeSingle<{ user_id: string }>();
    if (membership) {
      return { ok: false, error: "Student already has access to this bundle." };
    }
  }

  if (courseId) {
    const { data: existing } = await admin
      .from("enrollments")
      .select("id, status")
      .eq("student_id", input.userId)
      .eq("course_id", courseId)
      .maybeSingle<{ id: string; status: string }>();
    if (existing?.status === "active") {
      return {
        ok: false,
        error: "Student already has an active enrollment for this course.",
      };
    }
  }

  const paidAt = new Date().toISOString();
  const { data: order, error: orderError } = await admin
    .from("orders")
    .insert({
      user_id: input.userId,
      course_id: courseId,
      group_id: groupId,
      status: "paid",
      currency,
      amount_total: amountTotal,
      stripe_checkout_session_id: null,
      stripe_price_id: input.stripePriceId || null,
      payment_channel: input.paymentChannel,
      payment_reference: input.paymentReference?.trim() || null,
      created_by: input.createdBy,
      paid_at: paidAt,
    } as never)
    .select("*")
    .maybeSingle<OrderRow>();

  if (orderError || !order) {
    return { ok: false, error: orderError?.message || "Failed to create order." };
  }

  const sourceReference = `offline:${order.id}`;

  try {
    if (courseId) {
      const enroll = await enrollCourseOffline({
        userId: input.userId,
        courseId,
        sourceReference,
      });
      if (!enroll.ok) {
        throw new Error(enroll.error);
      }
      await attachEnrollmentToOrder(order.id, enroll.enrollmentId);
      return { ok: true, order: { ...order, enrollment_id: enroll.enrollmentId } };
    }

    const bundleCourseIds = await getGroupCourseIdsAdmin(groupId!);
    await ensureGroupMembership(input.userId, groupId!);
    const result = await materializeGroupCourseEnrollments({
      userId: input.userId,
      groupId: groupId!,
      courseIds: bundleCourseIds,
      enrollmentSource: "admin",
      sourceReference,
    });
    if (result.errors.length > 0 && result.enrolled === 0) {
      throw new Error(result.errors.join("; "));
    }

    return { ok: true, order };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Fulfillment failed.";
    await admin
      .from("orders")
      .update({ status: "failed" } as never)
      .eq("id", order.id);
    return { ok: false, error: message };
  }
}
