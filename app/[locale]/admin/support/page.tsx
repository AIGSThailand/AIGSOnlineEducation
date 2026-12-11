import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/features/courses/permissions";
import { listSupportTicketsForAdmin } from "@/features/support/queries";
import { Badge } from "@/components/ui/badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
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
  const courses = Array.from(new Set(feedback.map((item) => item.course))).sort();
  const category = searchParams?.feedbackCategory || "";
  const course = searchParams?.feedbackCourse || "";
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
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Support inbox</h1>
        <p className="text-sm text-slate-500">Review and reply to student tickets</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={s === "all" ? "/admin/support" : `/admin/support?status=${s}`}
            className={`rounded-sm px-3 py-1.5 text-sm font-medium capitalize ${
              status === s
                ? "bg-brand-600 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {statusLabel(s)}
          </Link>
        ))}
      </div>

      {courses.length > 0 || category || course ? (
        <form className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="status" value={status} />
          <label className="grid gap-1 text-sm font-medium">
            Lesson feedback category
            <select
              name="feedbackCategory"
              defaultValue={category}
              className="rounded-sm border px-3 py-2"
            >
              <option value="">Any category</option>
              <option value="Suggestion">Suggestion</option>
              <option value="Unclear material">Unclear material</option>
              <option value="Problem">Problem</option>
            </select>
          </label>
          <label className="grid gap-1 text-sm font-medium">
            Feedback course
            <select
              name="feedbackCourse"
              defaultValue={course}
              className="rounded-sm border px-3 py-2"
            >
              <option value="">Any course</option>
              {courses.map((title) => (
                <option key={title}>{title}</option>
              ))}
            </select>
          </label>
          <button type="submit" className="rounded-sm border px-3 py-2 text-sm font-semibold">
            Apply filters
          </button>
        </form>
      ) : null}

      <Card className="overflow-hidden p-0">
        <CardHeader className="border-b border-slate-100 p-4">
          <CardTitle>Tickets ({tickets.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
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
                    <td colSpan={6} className="px-6 py-8 text-center text-slate-500">
                      <p>No tickets in this view.</p>
                      {hasFilter ? (
                        <Link
                          href="/admin/support"
                          className="mt-2 inline-block text-sm font-semibold text-brand-600 hover:text-brand-700"
                        >
                          Clear filters
                        </Link>
                      ) : null}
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
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
