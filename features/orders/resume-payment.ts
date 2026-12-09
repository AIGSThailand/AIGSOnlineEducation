import { createAdminClient } from "@/lib/supabase/admin";
import { getStripe } from "@/lib/stripe/server";
import { createCourseOrBundleCheckoutSession } from "@/lib/stripe/create-course-checkout";
import { markOrderPaidFromCheckoutSession } from "@/features/orders/from-checkout";
import type { OrderListItem } from "@/features/orders/queries";

const RESUMABLE: ReadonlySet<string> = new Set(["pending", "failed", "cancelled"]);

export type ResumePaymentResult =
  | { ok: true; url: string }
  | { ok: false; error: string; status: number; alreadyPaid?: boolean };

/**
 * Resume checkout for an unpaid order: reuse open Stripe session URL, or create a new session.
 */
export async function resumeOrderPayment(params: {
  order: OrderListItem;
  userId: string;
  userEmail: string;
}): Promise<ResumePaymentResult> {
  const { order, userId, userEmail } = params;

  if (order.userId !== userId) {
    return { ok: false, error: "Order not found.", status: 404 };
  }

  if (order.status === "paid") {
    return {
      ok: false,
      error: "This order is already paid.",
      status: 400,
      alreadyPaid: true,
    };
  }

  if (order.status === "refunded") {
    return {
      ok: false,
      error: "Refunded orders cannot be paid again. Purchase the course from the catalog.",
      status: 400,
    };
  }

  if (!RESUMABLE.has(order.status)) {
    return { ok: false, error: `Cannot continue payment for status “${order.status}”.`, status: 400 };
  }

  if (order.paymentChannel !== "stripe" || !order.stripeCheckoutSessionId) {
    return {
      ok: false,
      error: "This order was paid offline and cannot use Stripe Checkout.",
      status: 400,
    };
  }

  // 1) Reuse existing open Checkout Session when possible
  try {
    const existing = await getStripe().checkout.sessions.retrieve(order.stripeCheckoutSessionId);

    if (existing.status === "complete") {
      const paid =
        existing.payment_status === "paid" || existing.payment_status === "no_payment_required";
      if (paid) {
        await markOrderPaidFromCheckoutSession({
          session: existing,
          userId,
          courseId: order.courseId,
          groupId: order.groupId,
          stripePriceId: order.stripePriceId,
        });
        return {
          ok: false,
          error: "Payment already completed. Refresh your orders list.",
          status: 400,
          alreadyPaid: true,
        };
      }
    }

    if (existing.status === "open" && existing.url) {
      return { ok: true, url: existing.url };
    }
  } catch (err) {
    console.warn(
      `[Orders] Could not reuse checkout session ${order.stripeCheckoutSessionId}:`,
      err
    );
  }

  // 2) Expired / missing session → create a new Checkout Session and re-link this order
  const created = await createCourseOrBundleCheckoutSession({
    userId,
    userEmail,
    courseId: order.courseId,
    groupId: order.groupId,
    currency: order.currency,
    stripePriceId: order.stripePriceId,
  });

  if (!created.ok) {
    return { ok: false, error: created.error, status: created.status };
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("orders")
    .update({
      status: "pending",
      payment_channel: "stripe",
      stripe_checkout_session_id: created.session.id,
      stripe_payment_intent_id:
        typeof created.session.payment_intent === "string"
          ? created.session.payment_intent
          : created.session.payment_intent?.id || null,
      stripe_customer_id:
        typeof created.session.customer === "string"
          ? created.session.customer
          : created.session.customer?.id || null,
      stripe_price_id: created.priceId,
      currency: (created.session.currency || order.currency).toLowerCase(),
      amount_total: created.session.amount_total ?? order.amountTotal,
      paid_at: null,
      stripe_invoice_id: null,
    } as never)
    .eq("id", order.id)
    .eq("user_id", userId);

  if (error) {
    console.error("[Orders] Failed to re-link checkout session:", error.message);
    return { ok: false, error: "Could not update order for checkout.", status: 500 };
  }

  if (!created.session.url) {
    return { ok: false, error: "Stripe did not return a checkout URL.", status: 500 };
  }

  return { ok: true, url: created.session.url };
}
