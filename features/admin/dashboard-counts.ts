import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const EXPIRING_WITHIN_DAYS = 14;

/** Open + pending support tickets site-wide. */
export async function countOpenSupportTickets(): Promise<number> {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("support_tickets")
    .select("*", { count: "exact", head: true })
    .in("status", ["open", "pending"]);

  if (error) {
    console.error("[Dashboard] countOpenSupportTickets:", error.message);
    return 0;
  }
  return count ?? 0;
}

/** Active enrollments whose expires_at is within the next N days (not already past). */
export async function countEnrollmentsExpiringSoon(
  withinDays = EXPIRING_WITHIN_DAYS
): Promise<number> {
  const admin = createAdminClient();
  const now = new Date();
  const until = new Date(now.getTime());
  until.setUTCDate(until.getUTCDate() + withinDays);

  const { count, error } = await admin
    .from("enrollments")
    .select("*", { count: "exact", head: true })
    .eq("status", "active")
    .not("expires_at", "is", null)
    .gte("expires_at", now.toISOString())
    .lte("expires_at", until.toISOString());

  if (error) {
    console.error("[Dashboard] countEnrollmentsExpiringSoon:", error.message);
    return 0;
  }
  return count ?? 0;
}

export { EXPIRING_WITHIN_DAYS };
