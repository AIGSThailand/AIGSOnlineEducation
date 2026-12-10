"use server";

import { revalidatePath } from "next/cache";
import { requireOrdersStaff } from "@/lib/auth/staff";
import { ensureStudentForOfflineOrder } from "@/features/orders/ensure-student";
import { createAndFulfillOfflineOrder } from "@/features/orders/fulfill-offline";
import { retryEnrollmentForPaidOrder } from "@/features/orders/retry-enrollment";
import { createOfflineOrderSchema } from "@/features/orders/schema";
import { getPublicPriceDetails } from "@/lib/stripe/public-price";
import { createAdminClient } from "@/lib/supabase/admin";

const ZERO_DECIMAL = new Set([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "JPY",
  "KMF",
  "KRW",
  "MGA",
  "PYG",
  "RWF",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
]);

function toMinorUnits(amountMajor: number, currency: string): number {
  const code = currency.toUpperCase();
  const major = Number(amountMajor);
  if (!Number.isFinite(major) || major <= 0) return 0;
  if (ZERO_DECIMAL.has(code)) return Math.round(major);
  return Math.round(major * 100);
}

type ActionResult =
  | { success: true; orderId: string }
  | { success: false; error: string };

export async function createOfflineOrderAction(input: unknown): Promise<ActionResult> {
  const adminUser = await requireOrdersStaff();
  const parsed = createOfflineOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message || "Invalid input." };
  }

  const data = parsed.data;
  const courseId = data.itemKind === "course" ? data.courseId || null : null;
  const groupId = data.itemKind === "bundle" ? data.groupId || null : null;

  let userId = data.userId || null;
  if (data.studentMode === "new") {
    const ensured = await ensureStudentForOfflineOrder({
      email: data.newStudentEmail || "",
      firstName: data.newStudentFirstName,
      lastName: data.newStudentLastName,
    });
    if (!ensured.ok) {
      return { success: false, error: ensured.error };
    }
    userId = ensured.userId;
  }

  if (!userId) {
    return { success: false, error: "Select or create a student." };
  }

  const db = createAdminClient();
  let stripePriceId: string | null = null;
  if (courseId) {
    const { data: course } = await db
      .from("courses")
      .select("stripe_price_id")
      .eq("id", courseId)
      .maybeSingle<{ stripe_price_id: string | null }>();
    stripePriceId = course?.stripe_price_id ?? null;
  } else if (groupId) {
    const { data: group } = await db
      .from("groups")
      .select("stripe_price_id")
      .eq("id", groupId)
      .maybeSingle<{ stripe_price_id: string | null }>();
    stripePriceId = group?.stripe_price_id ?? null;
  }

  const amountTotal = toMinorUnits(data.amountMajor, data.currency);
  if (amountTotal <= 0) {
    return { success: false, error: "Amount must be greater than zero." };
  }

  const result = await createAndFulfillOfflineOrder({
    userId,
    courseId,
    groupId,
    currency: data.currency,
    amountTotal,
    paymentChannel: data.paymentChannel,
    paymentReference: data.paymentReference,
    createdBy: adminUser.id,
    stripePriceId,
  });

  if (!result.ok) {
    return { success: false, error: result.error };
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${result.order.id}`);
  revalidatePath("/admin/users");
  revalidatePath("/student/orders");
  revalidatePath("/admin/enrollments");
  if (courseId) revalidatePath(`/courses/${courseId}`);
  if (groupId) revalidatePath(`/bundles/${groupId}`);

  return { success: true, orderId: result.order.id };
}

export async function suggestOfflinePriceAction(input: {
  itemKind: "course" | "bundle";
  courseId?: string | null;
  groupId?: string | null;
}): Promise<
  | { success: true; currency: string; amountMajor: number; formatted: string }
  | { success: false; error: string }
> {
  await requireOrdersStaff();

  const db = createAdminClient();
  let priceId: string | null = null;

  if (input.itemKind === "course" && input.courseId) {
    const { data } = await db
      .from("courses")
      .select("stripe_price_id")
      .eq("id", input.courseId)
      .maybeSingle<{ stripe_price_id: string | null }>();
    priceId = data?.stripe_price_id ?? null;
  } else if (input.itemKind === "bundle" && input.groupId) {
    const { data } = await db
      .from("groups")
      .select("stripe_price_id")
      .eq("id", input.groupId)
      .maybeSingle<{ stripe_price_id: string | null }>();
    priceId = data?.stripe_price_id ?? null;
  }

  if (!priceId) {
    return { success: false, error: "No Stripe price linked — enter amount manually." };
  }

  const details = await getPublicPriceDetails(priceId);
  if (!details) {
    return { success: false, error: "Could not load Stripe price — enter amount manually." };
  }

  const primary =
    details.options.find((o) => o.currency === details.currency) || details.options[0];
  if (!primary) {
    return { success: false, error: "Could not load Stripe price — enter amount manually." };
  }

  const divisor = ZERO_DECIMAL.has(primary.currency.toUpperCase()) ? 1 : 100;
  return {
    success: true,
    currency: primary.currency,
    amountMajor: primary.unitAmount / divisor,
    formatted: primary.formatted,
  };
}

/** Grant access for a paid order that is missing enrollment — never charges again. */
export async function retryEnrollmentAction(
  orderId: string
): Promise<{ success: true } | { success: false; error: string }> {
  await requireOrdersStaff();
  if (!orderId?.trim()) {
    return { success: false, error: "Order id is required." };
  }

  const result = await retryEnrollmentForPaidOrder(orderId.trim());
  if (!result.ok) {
    return { success: false, error: result.error };
  }

  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/dashboard");
  revalidatePath("/admin/enrollments");
  if (result.order.courseId) revalidatePath(`/courses/${result.order.courseId}`);
  if (result.order.groupId) revalidatePath(`/bundles/${result.order.groupId}`);

  return { success: true };
}
