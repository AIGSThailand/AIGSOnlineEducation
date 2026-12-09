import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderRow, OrderStatus } from "@/features/orders/types";
import { invoiceIdFromCheckoutSession } from "@/lib/stripe/order-documents";
import type Stripe from "stripe";

function paymentIntentIdOf(session: Stripe.Checkout.Session): string | null {
  return typeof session.payment_intent === "string"
    ? session.payment_intent
    : session.payment_intent?.id || null;
}

function customerIdOf(session: Stripe.Checkout.Session): string | null {
  return typeof session.customer === "string"
    ? session.customer
    : session.customer?.id || null;
}

function priceIdFromSession(session: Stripe.Checkout.Session): string | null {
  const line = session.line_items?.data?.[0];
  if (!line?.price) return null;
  return typeof line.price === "string" ? line.price : line.price.id;
}

export type UpsertOrderInput = {
  userId: string;
  courseId?: string | null;
  groupId?: string | null;
  status: OrderStatus;
  currency: string;
  amountTotal: number;
  stripeCheckoutSessionId: string;
  stripePaymentIntentId?: string | null;
  stripeCustomerId?: string | null;
  stripePriceId?: string | null;
  stripeInvoiceId?: string | null;
  enrollmentId?: string | null;
  paidAt?: string | null;
};

export async function upsertOrderByCheckoutSession(
  input: UpsertOrderInput
): Promise<{ ok: true; order: OrderRow } | { ok: false; error: string }> {
  if (!input.courseId && !input.groupId) {
    return { ok: false, error: "Order requires course_id or group_id." };
  }

  const admin = createAdminClient();
  const currency = input.currency.toLowerCase();
  const paidAt =
    input.status === "paid"
      ? input.paidAt || new Date().toISOString()
      : input.paidAt ?? null;

  const { data, error } = await admin
    .from("orders")
    .upsert(
      {
        user_id: input.userId,
        course_id: input.courseId || null,
        group_id: input.groupId || null,
        enrollment_id: input.enrollmentId ?? null,
        status: input.status,
        currency,
        amount_total: Math.max(0, Math.round(input.amountTotal)),
        stripe_checkout_session_id: input.stripeCheckoutSessionId,
        stripe_payment_intent_id: input.stripePaymentIntentId || null,
        stripe_customer_id: input.stripeCustomerId || null,
        stripe_price_id: input.stripePriceId || null,
        stripe_invoice_id: input.stripeInvoiceId || null,
        payment_channel: "stripe",
        paid_at: paidAt,
      } as never,
      { onConflict: "stripe_checkout_session_id" }
    )
    .select("*")
    .maybeSingle<OrderRow>();

  if (error || !data) {
    return { ok: false, error: error?.message || "Failed to upsert order." };
  }

  return { ok: true, order: data };
}

export async function createPendingOrderFromCheckoutSession(params: {
  session: Stripe.Checkout.Session;
  userId: string;
  courseId?: string | null;
  groupId?: string | null;
  stripePriceId?: string | null;
}): Promise<{ ok: true; order: OrderRow } | { ok: false; error: string }> {
  const { session, userId, courseId, groupId, stripePriceId } = params;
  return upsertOrderByCheckoutSession({
    userId,
    courseId,
    groupId,
    status: "pending",
    currency: (session.currency || "usd").toLowerCase(),
    amountTotal: session.amount_total ?? 0,
    stripeCheckoutSessionId: session.id,
    stripePaymentIntentId: paymentIntentIdOf(session),
    stripeCustomerId: customerIdOf(session),
    stripePriceId: stripePriceId || priceIdFromSession(session),
    stripeInvoiceId: invoiceIdFromCheckoutSession(session),
  });
}

export async function markOrderPaidFromCheckoutSession(params: {
  session: Stripe.Checkout.Session;
  userId: string;
  courseId?: string | null;
  groupId?: string | null;
  enrollmentId?: string | null;
  stripePriceId?: string | null;
}): Promise<{ ok: true; order: OrderRow } | { ok: false; error: string }> {
  const { session, userId, courseId, groupId, enrollmentId, stripePriceId } = params;
  return upsertOrderByCheckoutSession({
    userId,
    courseId,
    groupId,
    enrollmentId,
    status: "paid",
    currency: (session.currency || "usd").toLowerCase(),
    amountTotal: session.amount_total ?? 0,
    stripeCheckoutSessionId: session.id,
    stripePaymentIntentId: paymentIntentIdOf(session),
    stripeCustomerId: customerIdOf(session),
    stripePriceId: stripePriceId || priceIdFromSession(session),
    stripeInvoiceId: invoiceIdFromCheckoutSession(session),
    paidAt: new Date().toISOString(),
  });
}

export async function attachEnrollmentToOrder(
  orderId: string,
  enrollmentId: string
): Promise<void> {
  const admin = createAdminClient();
  await admin
    .from("orders")
    .update({ enrollment_id: enrollmentId } as never)
    .eq("id", orderId)
    .is("enrollment_id", null);
}
