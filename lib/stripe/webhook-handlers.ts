import { syncStripeSubscriptionToDatabase } from "./sync";
import { stripe } from "./server";
import {
  enrollStudentFromCheckoutSession,
  enrollStudentFromGroupCheckoutSession,
  resolveCheckoutEnrollmentTargets,
} from "./enroll-from-checkout";
import {
  attachEnrollmentToOrder,
  markOrderPaidFromCheckoutSession,
} from "@/features/orders/from-checkout";
import { createAdminClient } from "@/lib/supabase/admin";
import type Stripe from "stripe";

async function recordPaidOrderThenEnroll(session: Stripe.Checkout.Session) {
  const { userId, courseId, groupId } = await resolveCheckoutEnrollmentTargets(session);

  console.log(
    `[Stripe Webhook] checkout.session.completed session=${session.id} user=${userId ?? "null"} course=${courseId ?? "null"} group=${groupId ?? "null"} mode=${session.mode} currency=${session.currency ?? "null"}`
  );

  if (session.mode === "subscription" && session.subscription) {
    const subscriptionId =
      typeof session.subscription === "string" ? session.subscription : session.subscription.id;

    const subscription = await stripe.subscriptions.retrieve(subscriptionId);
    await syncStripeSubscriptionToDatabase(subscription, userId || undefined);
  }

  if (!userId) {
    console.warn(`[Stripe Webhook] Skipping order/enrollment — session ${session.id} has no user`);
    return;
  }

  if (groupId) {
    const orderResult = await markOrderPaidFromCheckoutSession({
      session,
      userId,
      groupId,
      courseId: null,
    });
    if (!orderResult.ok) {
      console.error(`[Stripe Webhook] Order upsert failed for ${session.id}: ${orderResult.error}`);
    }

    const result = await enrollStudentFromGroupCheckoutSession(session, {
      userId,
      groupId,
    });
    if (!result.ok) {
      console.error(`[Stripe Webhook] Bundle enrollment failed for ${session.id}: ${result.error}`);
    } else if (result.kind === "group") {
      console.log(
        `[Stripe Webhook] Student ${result.userId} enrolled into bundle ${result.groupId} (${result.enrolled}/${result.courseIds.length} courses)`
      );
    }
    return;
  }

  if (!courseId) {
    console.warn(
      `[Stripe Webhook] Skipping enrollment — session ${session.id} has no metadata.course_id or group_id`
    );
    return;
  }

  const orderResult = await markOrderPaidFromCheckoutSession({
    session,
    userId,
    courseId,
    groupId: null,
  });
  if (!orderResult.ok) {
    console.error(`[Stripe Webhook] Order upsert failed for ${session.id}: ${orderResult.error}`);
  }

  const result = await enrollStudentFromCheckoutSession(session, {
    userId,
    courseId,
  });

  if (!result.ok) {
    console.error(`[Stripe Webhook] Enrollment failed for ${session.id}: ${result.error}`);
    return;
  }

  if (result.kind === "course") {
    console.log(
      `[Stripe Webhook] Student ${result.userId} enrolled into course ${result.courseId} (created=${result.created})`
    );

    if (orderResult.ok) {
      const admin = createAdminClient();
      const { data: enrollment } = await admin
        .from("enrollments")
        .select("id")
        .eq("student_id", result.userId)
        .eq("course_id", result.courseId)
        .maybeSingle<{ id: string }>();
      if (enrollment?.id) {
        await attachEnrollmentToOrder(orderResult.order.id, enrollment.id);
      }
    }
  }
}

/**
 * Handles checkout.session.completed
 * Records the order, then links purchased course/subscription and auto-enrolls.
 */
export async function handleCheckoutSessionCompleted(session: Stripe.Checkout.Session) {
  await recordPaidOrderThenEnroll(session);
}

/**
 * Handles customer.subscription.created
 */
export async function handleSubscriptionCreated(subscription: Stripe.Subscription) {
  console.log(`[Stripe Webhook] Processing customer.subscription.created: ${subscription.id}`);
  await syncStripeSubscriptionToDatabase(subscription);
}

/**
 * Handles customer.subscription.updated
 */
export async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  console.log(`[Stripe Webhook] Processing customer.subscription.updated: ${subscription.id}`);
  await syncStripeSubscriptionToDatabase(subscription);
}

/**
 * Handles customer.subscription.deleted
 */
export async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  console.log(`[Stripe Webhook] Processing customer.subscription.deleted: ${subscription.id}`);
  await syncStripeSubscriptionToDatabase(subscription);
}

/**
 * Handles invoice.paid
 */
export async function handleInvoicePaid(invoice: Stripe.Invoice) {
  console.log(`[Stripe Webhook] Processing invoice.paid for invoice: ${invoice.id}`);
  if (invoice.subscription) {
    const subId =
      typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription.id;
    const subscription = await stripe.subscriptions.retrieve(subId);
    await syncStripeSubscriptionToDatabase(subscription);
  }
}

/**
 * Handles invoice.payment_failed
 */
export async function handleInvoicePaymentFailed(invoice: Stripe.Invoice) {
  console.warn(`[Stripe Webhook] Payment failed for invoice: ${invoice.id}`);
  if (invoice.subscription) {
    const subId =
      typeof invoice.subscription === "string" ? invoice.subscription : invoice.subscription.id;
    const subscription = await stripe.subscriptions.retrieve(subId);
    await syncStripeSubscriptionToDatabase(subscription);
  }
}
