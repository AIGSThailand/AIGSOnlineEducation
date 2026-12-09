import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderPaymentChannel, OrderStatus } from "@/features/orders/types";

export type OrderListItem = {
  id: string;
  userId: string;
  courseId: string | null;
  groupId: string | null;
  enrollmentId: string | null;
  status: OrderStatus;
  currency: string;
  amountTotal: number;
  stripeCheckoutSessionId: string | null;
  stripePaymentIntentId: string | null;
  stripeCustomerId: string | null;
  stripePriceId: string | null;
  stripeInvoiceId: string | null;
  paymentChannel: OrderPaymentChannel;
  paymentReference: string | null;
  createdBy: string | null;
  createdByName: string | null;
  paidAt: string | null;
  createdAt: string;
  updatedAt: string;
  courseTitle: string | null;
  groupName: string | null;
  userEmail: string | null;
  userName: string | null;
};

export type OfflineOrderCatalogOption = {
  id: string;
  label: string;
  stripePriceId: string | null;
};

export type OfflineOrderStudentOption = {
  id: string;
  label: string;
  email: string;
};

type OrderJoinRow = {
  id: string;
  user_id: string;
  course_id: string | null;
  group_id: string | null;
  enrollment_id: string | null;
  status: OrderStatus;
  currency: string;
  amount_total: number;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  stripe_customer_id: string | null;
  stripe_price_id: string | null;
  stripe_invoice_id: string | null;
  payment_channel: OrderPaymentChannel;
  payment_reference: string | null;
  created_by: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
  courses: { title: string } | null;
  groups: { name: string } | null;
  profiles: { email: string; first_name: string | null; last_name: string | null } | null;
  created_by_profile: {
    email: string;
    first_name: string | null;
    last_name: string | null;
  } | null;
};

function displayName(
  profile: { email: string; first_name: string | null; last_name: string | null } | null
): string | null {
  if (!profile) return null;
  const first = profile.first_name?.trim() || "";
  const last = profile.last_name?.trim() || "";
  const name = `${first} ${last}`.trim();
  return name || profile.email || null;
}

function mapOrderRow(row: OrderJoinRow): OrderListItem {
  return {
    id: row.id,
    userId: row.user_id,
    courseId: row.course_id,
    groupId: row.group_id,
    enrollmentId: row.enrollment_id,
    status: row.status,
    currency: row.currency,
    amountTotal: row.amount_total,
    stripeCheckoutSessionId: row.stripe_checkout_session_id,
    stripePaymentIntentId: row.stripe_payment_intent_id,
    stripeCustomerId: row.stripe_customer_id,
    stripePriceId: row.stripe_price_id,
    stripeInvoiceId: row.stripe_invoice_id,
    paymentChannel: row.payment_channel ?? "stripe",
    paymentReference: row.payment_reference,
    createdBy: row.created_by,
    createdByName: displayName(row.created_by_profile),
    paidAt: row.paid_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    courseTitle: row.courses?.title ?? null,
    groupName: row.groups?.name ?? null,
    userEmail: row.profiles?.email ?? null,
    userName: displayName(row.profiles),
  };
}

const ORDER_SELECT = `
  id,
  user_id,
  course_id,
  group_id,
  enrollment_id,
  status,
  currency,
  amount_total,
  stripe_checkout_session_id,
  stripe_payment_intent_id,
  stripe_customer_id,
  stripe_price_id,
  stripe_invoice_id,
  payment_channel,
  payment_reference,
  created_by,
  paid_at,
  created_at,
  updated_at,
  courses:course_id ( title ),
  groups:group_id ( name ),
  profiles:user_id ( email, first_name, last_name ),
  created_by_profile:profiles!created_by ( email, first_name, last_name )
`;

const UNPAID_STATUSES: OrderStatus[] = ["pending", "failed", "cancelled"];

/** Count unpaid orders for the signed-in student (nav badge). */
export async function countUnpaidOrdersForUser(userId: string): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("orders")
    .select("*", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("payment_channel", "stripe")
    .in("status", UNPAID_STATUSES);

  if (error) {
    console.error("[Orders] countUnpaidOrdersForUser:", error.message);
    return 0;
  }
  return count ?? 0;
}

/** Recent unpaid Stripe orders for dashboard reminders (title + continue payment). */
export async function listUnpaidOrdersForUser(
  userId: string,
  limit = 5
): Promise<OrderListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("user_id", userId)
    .eq("payment_channel", "stripe")
    .in("status", UNPAID_STATUSES)
    .order("created_at", { ascending: false })
    .limit(limit)
    .returns<OrderJoinRow[]>();

  if (error) {
    console.error("[Orders] listUnpaidOrdersForUser:", error.message);
    return [];
  }
  return (data || []).map(mapOrderRow);
}

/** Count pending orders site-wide (admin nav badge). */
export async function countPendingOrdersForAdmin(): Promise<number> {
  const admin = createAdminClient();
  const { count, error } = await admin
    .from("orders")
    .select("*", { count: "exact", head: true })
    .eq("status", "pending");

  if (error) {
    console.error("[Orders] countPendingOrdersForAdmin:", error.message);
    return 0;
  }
  return count ?? 0;
}

export async function listOrdersForAdmin(status?: OrderStatus | "all"): Promise<OrderListItem[]> {
  const admin = createAdminClient();
  let query = admin
    .from("orders")
    .select(ORDER_SELECT)
    .order("created_at", { ascending: false })
    .limit(200);

  if (status && status !== "all") {
    query = query.eq("status", status);
  }

  const { data, error } = await query.returns<OrderJoinRow[]>();
  if (error) {
    console.error("[Orders] listOrdersForAdmin:", error.message);
    return [];
  }
  return (data || []).map(mapOrderRow);
}

export async function getOrderForAdmin(orderId: string): Promise<OrderListItem | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", orderId)
    .maybeSingle<OrderJoinRow>();

  if (error) {
    console.error("[Orders] getOrderForAdmin:", error.message);
    return null;
  }
  return data ? mapOrderRow(data) : null;
}

export async function listOrdersForUser(userId: string): Promise<OrderListItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(100)
    .returns<OrderJoinRow[]>();

  if (error) {
    console.error("[Orders] listOrdersForUser:", error.message);
    return [];
  }
  return (data || []).map(mapOrderRow);
}

export async function getOrderForUser(
  orderId: string,
  userId: string
): Promise<OrderListItem | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", orderId)
    .eq("user_id", userId)
    .maybeSingle<OrderJoinRow>();

  if (error) {
    console.error("[Orders] getOrderForUser:", error.message);
    return null;
  }
  return data ? mapOrderRow(data) : null;
}

/** Load order for document access: owner or admin. */
export async function getOrderForDocumentAccess(
  orderId: string,
  userId: string,
  isAdmin: boolean
): Promise<OrderListItem | null> {
  if (isAdmin) return getOrderForAdmin(orderId);
  return getOrderForUser(orderId, userId);
}

/** Catalog picks for the offline order form. */
export async function listOfflineOrderFormOptions(): Promise<{
  students: OfflineOrderStudentOption[];
  courses: OfflineOrderCatalogOption[];
  bundles: OfflineOrderCatalogOption[];
}> {
  const admin = createAdminClient();

  const [{ data: profiles }, { data: courses }, { data: groups }] = await Promise.all([
    admin
      .from("profiles")
      .select("id, email, first_name, last_name")
      .eq("role", "student")
      .order("created_at", { ascending: false })
      .limit(300)
      .returns<
        { id: string; email: string; first_name: string | null; last_name: string | null }[]
      >(),
    admin
      .from("courses")
      .select("id, title, stripe_price_id")
      .in("status", ["published", "draft"])
      .order("title", { ascending: true })
      .limit(500)
      .returns<{ id: string; title: string; stripe_price_id: string | null }[]>(),
    admin
      .from("groups")
      .select("id, name, stripe_price_id")
      .eq("status", "active")
      .order("name", { ascending: true })
      .limit(200)
      .returns<{ id: string; name: string; stripe_price_id: string | null }[]>(),
  ]);

  const students = (profiles || []).map((p) => {
    const name = `${p.first_name?.trim() || ""} ${p.last_name?.trim() || ""}`.trim();
    return {
      id: p.id,
      email: p.email,
      label: name ? `${name} (${p.email})` : p.email,
    };
  });

  return {
    students,
    courses: (courses || []).map((c) => ({
      id: c.id,
      label: c.title,
      stripePriceId: c.stripe_price_id,
    })),
    bundles: (groups || []).map((g) => ({
      id: g.id,
      label: g.name,
      stripePriceId: g.stripe_price_id,
    })),
  };
}
