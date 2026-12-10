import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderPaymentChannel, OrderStatus } from "@/features/orders/types";

export type OrderAccessState = "granted" | "missing" | "n/a";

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
  /** Paid orders only: whether the student has course/bundle access. */
  access: OrderAccessState;
};

export type AdminOrderListFilters = {
  status?: OrderStatus | "all";
  paymentChannel?: OrderPaymentChannel | "all";
  /** paid orders only: granted | missing | all */
  access?: "granted" | "missing" | "all";
  q?: string;
  from?: string;
  to?: string;
  page?: number;
  pageSize?: number;
};

export type AdminOrderListResult = {
  rows: OrderListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  /** True when the list query failed (distinct from an empty successful result). */
  error?: boolean;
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

function mapOrderRow(row: OrderJoinRow, access: OrderAccessState = "n/a"): OrderListItem {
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
    access,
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
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PAGE_SIZE_DEFAULT = 50;

async function resolveAccessForOrders(orders: OrderJoinRow[]): Promise<Map<string, OrderAccessState>> {
  const result = new Map<string, OrderAccessState>();
  const paid = orders.filter((o) => o.status === "paid");
  for (const o of orders) {
    if (o.status !== "paid") result.set(o.id, "n/a");
  }
  if (paid.length === 0) return result;

  const admin = createAdminClient();

  const coursePairs = paid.filter((o) => o.course_id && !o.enrollment_id);
  const groupPairs = paid.filter((o) => o.group_id);

  const activeCourseKeys = new Set<string>();
  if (coursePairs.length > 0) {
    const userIds = Array.from(new Set(coursePairs.map((o) => o.user_id)));
    const courseIds = Array.from(
      new Set(coursePairs.map((o) => o.course_id!).filter(Boolean))
    );
    const { data: enrollments } = await admin
      .from("enrollments")
      .select("student_id, course_id")
      .in("student_id", userIds)
      .in("course_id", courseIds)
      .eq("status", "active")
      .returns<{ student_id: string; course_id: string }[]>();
    for (const row of enrollments || []) {
      activeCourseKeys.add(`${row.student_id}:${row.course_id}`);
    }
  }

  const groupMemberKeys = new Set<string>();
  if (groupPairs.length > 0) {
    const userIds = Array.from(new Set(groupPairs.map((o) => o.user_id)));
    const groupIds = Array.from(new Set(groupPairs.map((o) => o.group_id!).filter(Boolean)));
    const { data: members } = await admin
      .from("group_users")
      .select("user_id, group_id")
      .in("user_id", userIds)
      .in("group_id", groupIds)
      .returns<{ user_id: string; group_id: string }[]>();
    for (const row of members || []) {
      groupMemberKeys.add(`${row.user_id}:${row.group_id}`);
    }
  }

  for (const o of paid) {
    if (o.course_id) {
      if (o.enrollment_id || activeCourseKeys.has(`${o.user_id}:${o.course_id}`)) {
        result.set(o.id, "granted");
      } else {
        result.set(o.id, "missing");
      }
      continue;
    }
    if (o.group_id) {
      result.set(
        o.id,
        groupMemberKeys.has(`${o.user_id}:${o.group_id}`) ? "granted" : "missing"
      );
      continue;
    }
    result.set(o.id, "missing");
  }

  return result;
}

export async function orderHasAccess(order: {
  status: OrderStatus;
  userId: string;
  courseId: string | null;
  groupId: string | null;
  enrollmentId: string | null;
}): Promise<OrderAccessState> {
  if (order.status !== "paid") return "n/a";
  const admin = createAdminClient();
  if (order.courseId) {
    if (order.enrollmentId) return "granted";
    const { data } = await admin
      .from("enrollments")
      .select("id")
      .eq("student_id", order.userId)
      .eq("course_id", order.courseId)
      .eq("status", "active")
      .maybeSingle<{ id: string }>();
    return data ? "granted" : "missing";
  }
  if (order.groupId) {
    const { data } = await admin
      .from("group_users")
      .select("user_id")
      .eq("user_id", order.userId)
      .eq("group_id", order.groupId)
      .maybeSingle<{ user_id: string }>();
    return data ? "granted" : "missing";
  }
  return "missing";
}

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
  return (data || []).map((row) => mapOrderRow(row, "n/a"));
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

/**
 * Paid orders where the student still lacks course enrollment or bundle membership.
 * Scans in pages (admin volume is manageable); used for dashboard work-queue count.
 */
export async function countPaidOrdersMissingAccess(): Promise<number> {
  const admin = createAdminClient();
  const pageSize = 200;
  let offset = 0;
  let missing = 0;

  while (true) {
    const { data, error } = await admin
      .from("orders")
      .select(ORDER_SELECT)
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .range(offset, offset + pageSize - 1)
      .returns<OrderJoinRow[]>();

    if (error) {
      console.error("[Orders] countPaidOrdersMissingAccess:", error.message);
      return missing;
    }
    const rows = data || [];
    if (rows.length === 0) break;

    const accessMap = await resolveAccessForOrders(rows);
    for (const row of rows) {
      if (accessMap.get(row.id) === "missing") missing += 1;
    }
    if (rows.length < pageSize) break;
    offset += pageSize;
    if (offset > 5000) break;
  }

  return missing;
}

export async function listOrdersForAdmin(
  filters: AdminOrderListFilters | OrderStatus | "all" = {}
): Promise<AdminOrderListResult> {
  const normalized: AdminOrderListFilters =
    typeof filters === "string" ? { status: filters } : filters || {};

  const page = Math.max(1, normalized.page ?? 1);
  const pageSize = Math.min(100, Math.max(10, normalized.pageSize ?? PAGE_SIZE_DEFAULT));
  const status = normalized.status && normalized.status !== "all" ? normalized.status : null;
  const channel =
    normalized.paymentChannel && normalized.paymentChannel !== "all"
      ? normalized.paymentChannel
      : null;
  const accessFilter = normalized.access && normalized.access !== "all" ? normalized.access : null;
  const q = normalized.q?.trim() || "";
  const from = normalized.from?.trim() || "";
  const to = normalized.to?.trim() || "";

  const admin = createAdminClient();

  // Access filter needs post-filter; fetch a wider window then page in memory when needed.
  if (accessFilter) {
    let query = admin
      .from("orders")
      .select(ORDER_SELECT)
      .eq("status", "paid")
      .order("created_at", { ascending: false })
      .limit(1000);

    if (channel) query = query.eq("payment_channel", channel);
    if (from) query = query.gte("created_at", `${from}T00:00:00.000Z`);
    if (to) query = query.lte("created_at", `${to}T23:59:59.999Z`);
    if (q) {
      if (UUID_RE.test(q)) {
        query = query.eq("id", q);
      } else {
        const safe = q.replace(/[%_,]/g, " ").trim();
        if (safe) {
          query = query.or(
            `payment_reference.ilike.%${safe}%,profiles.email.ilike.%${safe}%`
          );
        }
      }
    }

    const { data, error } = await query.returns<OrderJoinRow[]>();
    if (error) {
      console.error("[Orders] listOrdersForAdmin:", error.message);
      return { rows: [], total: 0, page, pageSize, totalPages: 1, error: true };
    }

    const rows = data || [];
    const accessMap = await resolveAccessForOrders(rows);
    let mapped = rows.map((row) => mapOrderRow(row, accessMap.get(row.id) || "n/a"));
    mapped = mapped.filter((row) => row.access === accessFilter);

    // Client-side email/reference filter if join filter was unreliable
    if (q && !UUID_RE.test(q)) {
      const needle = q.toLowerCase();
      mapped = mapped.filter(
        (row) =>
          row.userEmail?.toLowerCase().includes(needle) ||
          row.paymentReference?.toLowerCase().includes(needle) ||
          row.userName?.toLowerCase().includes(needle)
      );
    }

    const total = mapped.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    const start = (page - 1) * pageSize;
    return {
      rows: mapped.slice(start, start + pageSize),
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  // Standard path: DB pagination
  let countQuery = admin.from("orders").select("id", { count: "exact", head: true });
  let query = admin
    .from("orders")
    .select(ORDER_SELECT)
    .order("created_at", { ascending: false });

  if (status) {
    countQuery = countQuery.eq("status", status);
    query = query.eq("status", status);
  }
  if (channel) {
    countQuery = countQuery.eq("payment_channel", channel);
    query = query.eq("payment_channel", channel);
  }
  if (from) {
    const fromIso = `${from}T00:00:00.000Z`;
    countQuery = countQuery.gte("created_at", fromIso);
    query = query.gte("created_at", fromIso);
  }
  if (to) {
    const toIso = `${to}T23:59:59.999Z`;
    countQuery = countQuery.lte("created_at", toIso);
    query = query.lte("created_at", toIso);
  }

  if (q) {
    if (UUID_RE.test(q)) {
      countQuery = countQuery.eq("id", q);
      query = query.eq("id", q);
    } else {
      const safe = q.replace(/[%_,]/g, " ").trim();
      if (safe) {
        // Resolve matching user ids by email, then OR with payment_reference
        const { data: profiles } = await admin
          .from("profiles")
          .select("id")
          .ilike("email", `%${safe}%`)
          .limit(100)
          .returns<{ id: string }[]>();
        const userIds = (profiles || []).map((p) => p.id);
        if (userIds.length > 0) {
          countQuery = countQuery.or(
            `payment_reference.ilike.%${safe}%,user_id.in.(${userIds.join(",")})`
          );
          query = query.or(
            `payment_reference.ilike.%${safe}%,user_id.in.(${userIds.join(",")})`
          );
        } else {
          countQuery = countQuery.ilike("payment_reference", `%${safe}%`);
          query = query.ilike("payment_reference", `%${safe}%`);
        }
      }
    }
  }

  const fromIdx = (page - 1) * pageSize;
  const toIdx = fromIdx + pageSize - 1;

  const [{ count, error: countError }, { data, error }] = await Promise.all([
    countQuery,
    query.range(fromIdx, toIdx).returns<OrderJoinRow[]>(),
  ]);

  if (countError || error) {
    console.error(
      "[Orders] listOrdersForAdmin:",
      countError?.message || error?.message
    );
    return { rows: [], total: 0, page, pageSize, totalPages: 1, error: true };
  }

  const rows = data || [];
  const accessMap = await resolveAccessForOrders(rows);
  const mapped = rows.map((row) => mapOrderRow(row, accessMap.get(row.id) || "n/a"));
  const total = count ?? mapped.length;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return { rows: mapped, total, page, pageSize, totalPages };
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
  if (!data) return null;
  const accessMap = await resolveAccessForOrders([data]);
  return mapOrderRow(data, accessMap.get(data.id) || "n/a");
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
  return (data || []).map((row) => mapOrderRow(row, "n/a"));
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
  return data ? mapOrderRow(data, "n/a") : null;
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
