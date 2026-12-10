import { Link } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { StatCard } from "@/components/dashboard/stat-card";
import { countAdminAssignments, countAdminQuizzes } from "@/features/curriculum/admin-index";
import { countPaidOrdersMissingAccess } from "@/features/orders/queries";
import {
  countEnrollmentsExpiringSoon,
  countOpenSupportTickets,
  EXPIRING_WITHIN_DAYS,
} from "@/features/admin/dashboard-counts";
import { getStaffCapabilities } from "@/lib/auth/staff";
import {
  Users,
  BookOpen,
  GraduationCap,
  FileCheck,
  HelpCircle,
  AlertTriangle,
  LifeBuoy,
  Clock,
} from "lucide-react";

export default async function AdminDashboardPage() {
  const { platformAdmin, orders, studentRecords } = await getStaffCapabilities();
  const supabase = await createClient();

  const [
    userCount,
    courseCount,
    enrollmentCount,
    assignmentCount,
    quizCount,
    paidNoAccessCount,
    openTicketsCount,
    expiringSoonCount,
  ] = await Promise.all([
    platformAdmin
      ? supabase.from("profiles").select("*", { count: "exact", head: true }).then((r) => r.count ?? 0)
      : Promise.resolve(0),
    platformAdmin
      ? supabase.from("courses").select("*", { count: "exact", head: true }).then((r) => r.count ?? 0)
      : Promise.resolve(0),
    platformAdmin
      ? supabase
          .from("enrollments")
          .select("*", { count: "exact", head: true })
          .eq("status", "active")
          .then((r) => r.count ?? 0)
      : Promise.resolve(0),
    platformAdmin ? countAdminAssignments() : Promise.resolve(0),
    platformAdmin ? countAdminQuizzes() : Promise.resolve(0),
    orders ? countPaidOrdersMissingAccess() : Promise.resolve(0),
    platformAdmin ? countOpenSupportTickets() : Promise.resolve(0),
    studentRecords ? countEnrollmentsExpiringSoon() : Promise.resolve(0),
  ]);

  const showNeedsAttention = orders || studentRecords || platformAdmin;
  const attentionTotal =
    (orders ? paidNoAccessCount : 0) +
    (platformAdmin ? openTicketsCount : 0) +
    (studentRecords ? expiringSoonCount : 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin overview</h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          {platformAdmin
            ? "Work queue first — then platform totals for this environment."
            : orders
              ? "Desk work queue for orders and access recovery."
              : "Student records and enrollments that need attention."}
        </p>
      </div>

      {showNeedsAttention ? (
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Needs attention
          </h2>
          {attentionTotal === 0 ? (
            <p className="mb-4 rounded-sm border border-[var(--border)] bg-white px-4 py-3 text-sm text-slate-600">
              All clear — no items in your work queue right now.
            </p>
          ) : null}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {orders ? (
              <Link
                href="/admin/orders?status=paid&access=missing"
                className="group block rounded-sm focus-visible:outline-none"
              >
                <StatCard
                  interactive
                  title="Paid · no access"
                  value={paidNoAccessCount}
                  description="Paid orders missing course or bundle access"
                  icon={AlertTriangle}
                />
              </Link>
            ) : null}
            {platformAdmin ? (
              <Link
                href="/admin/support?status=needs_attention"
                className="group block rounded-sm focus-visible:outline-none"
              >
                <StatCard
                  interactive
                  title="Open support tickets"
                  value={openTicketsCount}
                  description="Tickets with status open or pending"
                  icon={LifeBuoy}
                />
              </Link>
            ) : null}
            {studentRecords ? (
              <Link
                href="/admin/enrollments?expiring=soon"
                className="group block rounded-sm focus-visible:outline-none"
              >
                <StatCard
                  interactive
                  title="Enrollments expiring soon"
                  value={expiringSoonCount}
                  description={`Active access ending within ${EXPIRING_WITHIN_DAYS} days`}
                  icon={Clock}
                />
              </Link>
            ) : null}
          </div>
        </div>
      ) : null}

      {platformAdmin ? (
        <div>
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">
            Platform
          </h2>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Link
              href="/admin/users"
              className="group block rounded-sm focus-visible:outline-none"
            >
              <StatCard
                interactive
                title="Total Users"
                value={userCount}
                description="Registered platform accounts"
                icon={Users}
              />
            </Link>
            <Link
              href="/admin/courses"
              className="group block rounded-sm focus-visible:outline-none"
            >
              <StatCard
                interactive
                title="Total Courses"
                value={courseCount}
                description="Published & draft courses"
                icon={BookOpen}
              />
            </Link>
            <Link
              href="/admin/enrollments"
              className="group block rounded-sm focus-visible:outline-none"
            >
              <StatCard
                interactive
                title="Active Enrollments"
                value={enrollmentCount}
                description="Enrollments with status active"
                icon={GraduationCap}
              />
            </Link>
            <Link
              href="/admin/assignments"
              className="group block rounded-sm focus-visible:outline-none"
            >
              <StatCard
                interactive
                title="Assignments"
                value={assignmentCount}
                description="Lessons completed by submission"
                icon={FileCheck}
              />
            </Link>
            <Link
              href="/admin/quizzes"
              className="group block rounded-sm focus-visible:outline-none"
            >
              <StatCard
                interactive
                title="Quizzes"
                value={quizCount}
                description="Quizzes across all courses"
                icon={HelpCircle}
              />
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
