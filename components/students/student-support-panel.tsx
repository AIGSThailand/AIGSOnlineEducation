import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { formatDateTime } from "@/lib/utils";
import type { SupportTicketListItem } from "@/features/support/types";

export function StudentSupportPanel({
  tickets,
  detailBasePath = "/admin/support",
}: {
  tickets: SupportTicketListItem[];
  /** Admin support inbox; null = list only (registrar) */
  detailBasePath?: string | null;
}) {
  if (tickets.length === 0) {
    return (
      <p className="rounded-sm border border-[var(--border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
        No support tickets for this student.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-sm border border-[var(--border)] bg-white">
      <table className="w-full text-left text-sm text-slate-700">
        <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Subject</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Priority</th>
            <th className="px-4 py-3">Updated</th>
            {detailBasePath ? <th className="px-4 py-3" /> : null}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tickets.map((ticket) => (
            <tr key={ticket.id} className="hover:bg-slate-50/50">
              <td className="px-4 py-3 font-medium text-slate-900">{ticket.subject}</td>
              <td className="px-4 py-3">
                <Badge variant="outline" className="capitalize">
                  {ticket.status}
                </Badge>
              </td>
              <td className="px-4 py-3 capitalize">{ticket.priority}</td>
              <td className="px-4 py-3 text-slate-500">{formatDateTime(ticket.updatedAt)}</td>
              {detailBasePath ? (
                <td className="px-4 py-3 text-right">
                  <Link
                    href={`${detailBasePath}/${ticket.id}`}
                    className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                  >
                    Open
                  </Link>
                </td>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
