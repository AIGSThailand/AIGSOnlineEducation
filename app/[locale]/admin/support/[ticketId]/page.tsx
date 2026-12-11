import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/features/courses/permissions";
import { getSupportTicketDetail } from "@/features/support/queries";
import { TicketThread } from "@/components/support/ticket-thread";
import { Badge } from "@/components/ui/badge";
import { PortalPageHeader } from "@/components/layout/portal-page-header";

interface PageProps {
  params: { ticketId: string };
}

export default async function AdminSupportTicketPage({ params }: PageProps) {
  await requireAdmin();
  const ticket = await getSupportTicketDetail(params.ticketId);
  if (!ticket) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PortalPageHeader
        title={ticket.subject}
        backHref="/admin/support"
        backLabel="Inbox"
        description={
          <>
            <p>
              {ticket.userName || "User"}
              {ticket.userEmail ? ` · ${ticket.userEmail}` : ""} · Priority: {ticket.priority}
            </p>
            <p className="mt-2">
              <Link
                href={`/admin/students/${ticket.userId}`}
                className="text-sm font-semibold text-brand-600 hover:text-brand-700"
              >
                Open student record
              </Link>
            </p>
          </>
        }
        actions={<Badge>{ticket.status}</Badge>}
      />
      <TicketThread
        ticketId={ticket.id}
        messages={ticket.messages}
        status={ticket.status}
        showStatusControls
      />
    </div>
  );
}
