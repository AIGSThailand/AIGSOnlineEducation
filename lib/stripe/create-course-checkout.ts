import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe/server";
import { getClientEnv } from "@/lib/env/client";
import { getOrCreateStripeCustomer } from "@/lib/stripe/sync";
import { getPublicPriceDetails } from "@/lib/stripe/public-price";
import { createAdminClient } from "@/lib/supabase/admin";

export type CreateCourseCheckoutInput = {
  userId: string;
  userEmail: string;
  courseId?: string | null;
  groupId?: string | null;
  currency: string;
  /** Prefer existing mapped price; falls back to course/group mapping. */
  stripePriceId?: string | null;
};

export type CreateCourseCheckoutResult =
  | { ok: true; session: Stripe.Checkout.Session; priceId: string | null }
  | { ok: false; error: string; status: number };

/**
 * Create a one-time Checkout Session for a course or bundle purchase.
 */
export async function createCourseOrBundleCheckoutSession(
  input: CreateCourseCheckoutInput
): Promise<CreateCourseCheckoutResult> {
  const currency = input.currency.toLowerCase();
  const courseId = input.courseId || null;
  const groupId = input.groupId || null;

  if (!courseId && !groupId) {
    return { ok: false, error: "courseId or groupId is required.", status: 400 };
  }

  const admin = createAdminClient();
  let priceId = input.stripePriceId || null;

  if (groupId) {
    const { data: group } = await admin
      .from("groups")
      .select("stripe_price_id, name, status")
      .eq("id", groupId)
      .maybeSingle<{ stripe_price_id: string | null; name: string; status: string }>();
    if (!group || group.status !== "active") {
      return { ok: false, error: "Bundle not found or not active.", status: 404 };
    }
    priceId = priceId || group.stripe_price_id;
  }

  if (courseId) {
    const { data: course } = await admin
      .from("courses")
      .select("stripe_price_id, title")
      .eq("id", courseId)
      .maybeSingle<{ stripe_price_id: string | null; title: string }>();
    if (!course) {
      return { ok: false, error: "Course not found.", status: 404 };
    }
    priceId = priceId || course.stripe_price_id;
  }

  if (!priceId) {
    return {
      ok: false,
      error: groupId
        ? "No Stripe price is mapped for this bundle."
        : "No Stripe price is mapped for this course.",
      status: 400,
    };
  }

  const priceDetails = await getPublicPriceDetails(priceId);
  if (!priceDetails) {
    return {
      ok: false,
      error: "Stripe price is missing, inactive, or not a one-time unit price.",
      status: 400,
    };
  }
  if (!priceDetails.options.some((o) => o.currency === currency)) {
    return {
      ok: false,
      error: `Currency ${currency.toUpperCase()} is not available for this price.`,
      status: 400,
    };
  }

  const { customerId } = await getOrCreateStripeCustomer(input.userId, input.userEmail);
  const { NEXT_PUBLIC_APP_URL: appUrl } = getClientEnv();

  const metadata: Record<string, string> = {
    supabase_user_id: input.userId,
    currency,
  };
  if (courseId) metadata.course_id = courseId;
  if (groupId) metadata.group_id = groupId;

  const successUrl = groupId
    ? `${appUrl}/bundles/${groupId}?checkout=success&session_id={CHECKOUT_SESSION_ID}`
    : `${appUrl}/courses/${courseId}?checkout=success&session_id={CHECKOUT_SESSION_ID}`;

  const cancelUrl = groupId
    ? `${appUrl}/student/orders`
    : `${appUrl}/student/orders`;

  const session = await getStripe().checkout.sessions.create({
    customer: customerId,
    client_reference_id: input.userId,
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [{ price: priceId, quantity: 1 }],
    currency,
    metadata,
    payment_intent_data: { metadata },
    invoice_creation: { enabled: true },
    after_expiration: {
      recovery: { enabled: true },
    },
    success_url: successUrl,
    cancel_url: cancelUrl,
  });

  return { ok: true, session, priceId };
}
