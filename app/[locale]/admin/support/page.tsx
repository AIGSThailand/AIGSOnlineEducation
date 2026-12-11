import { AdminDataTable } from "@/components/admin/data-table";
import { AdminFilterBar } from "@/components/admin/filter-bar";
import { AdminFilterPills } from "@/components/admin/filter-pills";
import { AdminEmptyState } from "@/components/admin/empty-state";
import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/features/courses/permissions";
import { listSupportTicketsForAdmin } from "@/features/support/queries";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { formatDateTime } from "@/lib/utils";
import type { SupportTicketStatus } from "@/types/database.types";

interface PageProps {
  searchParams?: { status?: string; feedbackCategory?: string; feedbackCourse?: string };
}

type StatusFilter = SupportTicketStatus | "all" | "needs_attention";

const STATUSES: StatusFilter[] = [
  "needs_attention",
  "all",
  "open",
  "pending",
  "resolved",
  "closed",
];

function statusLabel(s: StatusFilter): string {
  if (s === "needs_attention") return "Needs attention";
  return s;
}

export default async function AdminSupportPage({ searchParams }: PageProps) {
  await requireAdmin();
  const statusParam = searchParams?.status;
  const status: StatusFilter =
    statusParam && STATUSES.includes(statusParam as StatusFilter)
      ? (statusParam as StatusFilter)
      : "all";

  const inbox = await listSupportTicketsForAdmin(status);
  const feedback = inbox.flatMap((ticket) => {
    const match = /^Lesson feedback · (Suggestion|Unclear material|Problem) · ([\s\S]+)$/.exec(
      ticket.subject
    );
    return match ? [{ id: ticket.id, category: match[1], course: match[2] }] : [];
  });
  const category = searchParams?.feedbackCategory || "";
  const course = searchParams?.feedbackCourse || "";
  const courses = Array.from(
    new Set([...feedback.map((item) => item.course), ...(course ? [course] : [])])
  ).sort();
  const feedbackIds = new Set(
    feedback
      .filter(
        (item) => (!category || item.category === category) && (!course || item.course === course)
      )
      .map((item) => item.id)
  );
  const tickets = category || course ? inbox.filter((ticket) => feedbackIds.has(ticket.id)) : inbox;
  const hasFilter = status !== "all" || Boolean(category || course);

  return (
    <div className="space-y-6">
      <PortalPageHeader title="Support inbox" description="Review and reply to student tickets" />

      <AdminFilterPills
        items={STATUSES.map((s) => {
          const query = new URLSearchParams();
          if (s !== "all") query.set("status", s);
          if (category) query.set("feedbackCategory", category);
          if (course) query.set("feedbackCourse", course);
          return {
            label: statusLabel(s),
            href: query.size ? `/admin/support?${query}` : "/admin/support",
            active: status === s,
          };
        })}
      />

      {courses.length > 0 || category || course ? (
        <AdminFilterBar className="flex flex-wrap items-end">
          <input type="hidden" name="status" value={status} />
          <label className="grid gap-1 text-sm font-medium">
            Lesson feedback category
            <Select name="feedbackCategory" defaultValue={category}>
              <option value="">Any category</option>
              <option value="Suggestion">Suggestion</option>
              <option value="Unclear material">Unclear material</option>
              <option value="Problem">Problem</option>
            </Select>
          </label>
          <label className="grid w-full min-w-0 gap-1 text-sm font-medium sm:w-64">
            Feedback course
            <Select name="feedbackCourse" defaultValue={course}>
              <option value="">Any course</option>
              {courses.map((title) => (
                <option key={title}>{title}</option>
              ))}
            </Select>
          </label>
          <Button type="submit" variant="secondary">
            Apply filters
          </Button>
        </AdminFilterBar>
      ) : null}

      <AdminDataTable title={<>Tickets ({tickets.length})</>}>
        <table className="w-full text-left text-sm text-slate-700">
          <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-6 py-3">Subject</th>
              <th className="px-6 py-3">User</th>
              <th className="px-6 py-3">Status</th>
              <th className="px-6 py-3">Priority</th>
              <th className="px-6 py-3">Updated</th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {tickets.length === 0 ? (
              <tr>
                <td colSpan={6}>
                  <AdminEmptyState
                    title="No tickets in this view."
                    action={
                      hasFilter ? (
                        <Link
                          href="/admin/support"
                          className="mt-2 inline-block text-sm font-semibold text-brand-600 hover:text-brand-700"
                        >
                          Clear filters
                        </Link>
                      ) : null
                    }
                  />
                </td>
              </tr>
            ) : (
              tickets.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/50">
                  <td className="px-6 py-4 font-semibold text-slate-900">{t.subject}</td>
                  <td className="px-6 py-4">
                    <div>{t.userName || "—"}</div>
                    <div className="text-xs text-slate-500">{t.userEmail}</div>
                  </td>
                  <td className="px-6 py-4">
                    <Badge>{t.status}</Badge>
                  </td>
                  <td className="px-6 py-4 capitalize">{t.priority}</td>
                  <td className="px-6 py-4 text-slate-500">{formatDateTime(t.updatedAt)}</td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      href={`/admin/support/${t.id}`}
                      className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </AdminDataTable>
    </div>
  );
}
