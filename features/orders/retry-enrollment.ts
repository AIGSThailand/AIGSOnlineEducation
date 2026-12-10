import { createAdminClient } from "@/lib/supabase/admin";
import {
  ensureGroupMembership,
  materializeGroupCourseEnrollments,
} from "@/features/groups/materialize";
import { getGroupCourseIdsAdmin } from "@/features/groups/queries";
import { attachEnrollmentToOrder } from "@/features/orders/from-checkout";
import { getOrderForAdmin, orderHasAccess } from "@/features/orders/queries";
import type { OrderListItem } from "@/features/orders/queries";

export type RetryEnrollmentResult =
  | { ok: true; order: OrderListItem }
  | { ok: false; error: string };

/**
 * Grant course/bundle access for an already-paid order. Never charges Stripe or creates a payment.
 */
export async function retryEnrollmentForPaidOrder(
  orderId: string
): Promise<RetryEnrollmentResult> {
  const order = await getOrderForAdmin(orderId);
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status !== "paid") {
    return { ok: false, error: "Only paid orders can retry enrollment." };
  }

  const access = await orderHasAccess(order);
  if (access === "granted") {
    return { ok: false, error: "Access is already granted for this order." };
  }

  const admin = createAdminClient();
  const sourceReference = `retry:${order.id}`;

  if (order.courseId) {
    const { data: courseAccess } = await admin
      .from("courses")
      .select("access_expiration_enabled, access_period_days")
      .eq("id", order.courseId)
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
          student_id: order.userId,
          course_id: order.courseId,
          status: "active",
          enrollment_source: "admin",
          source_reference: sourceReference,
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

    await attachEnrollmentToOrder(order.id, enrollment.id);
    const refreshed = await getOrderForAdmin(order.id);
    return { ok: true, order: refreshed || { ...order, enrollmentId: enrollment.id, access: "granted" } };
  }

  if (order.groupId) {
    const courseIds = await getGroupCourseIdsAdmin(order.groupId);
    if (courseIds.length === 0) {
      return { ok: false, error: "This bundle has no courses attached." };
    }

    await ensureGroupMembership(order.userId, order.groupId);
    const result = await materializeGroupCourseEnrollments({
      userId: order.userId,
      groupId: order.groupId,
      courseIds,
      enrollmentSource: "admin",
      sourceReference,
    });

    if (result.errors.length > 0 && result.enrolled === 0) {
      return { ok: false, error: result.errors.join("; ") };
    }

    const refreshed = await getOrderForAdmin(order.id);
    return { ok: true, order: refreshed || { ...order, access: "granted" } };
  }

  return { ok: false, error: "Order has no course or bundle to enroll." };
}
