import { getFormatter, getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireAuth } from "@/lib/auth/permissions";
import { listMySupportTickets } from "@/features/support/queries";
import { CreateTicketForm } from "@/components/support/create-ticket-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { APP_TIME_ZONE } from "@/i18n/routing";

export default async function StudentSupportPage({
  searchParams,
}: {
  searchParams?: { subject?: string; lesson?: string };
}) {
  const user = await requireAuth();
  const tickets = await listMySupportTickets(user.id);
  const t = await getTranslations("StudentSupport");
  const format = await getFormatter();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PortalPageHeader title={t("title")} description={t("description")} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <Card className="p-4 sm:p-6">
          <h2 className="mb-4 text-lg font-semibold">{t("newTicket")}</h2>
          <CreateTicketForm
            plain
            initialSubject={searchParams?.subject?.slice(0, 200)}
            initialBody={
              searchParams?.lesson &&
              /^\/courses\/[a-f0-9-]+\/lessons\/[a-f0-9-]+$/.test(searchParams.lesson)
                ? `${t("lessonContext", { path: searchParams.lesson })}\n\n`
                : ""
            }
          />
        </Card>

        <Card className="overflow-hidden p-0">
          <h2 className="border-b border-[var(--border)] px-4 py-3 text-lg font-semibold sm:px-6">
            {t("tickets", { count: tickets.length })}
          </h2>
          {tickets.length === 0 ? (
            <p className="px-6 py-8 text-center text-sm text-[var(--text-secondary)]">
              {t("empty")}
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border)]">
              {tickets.map((ticket) => (
                <li key={ticket.id}>
                  <Link
                    href={`/student/support/${ticket.id}`}
                    className="flex flex-wrap items-start justify-between gap-2 px-4 py-4 hover:bg-[var(--surface-muted)] focus-visible:-outline-offset-2 sm:px-6"
                  >
                    <div className="min-w-0 flex-1 basis-40">
                      <div className="break-words text-sm font-semibold">{ticket.subject}</div>
                      <div className="mt-1 text-xs text-[var(--text-secondary)]">
                        {t("updated", {
                          date: format.dateTime(new Date(ticket.updatedAt), {
                            dateStyle: "medium",
                            timeStyle: "short",
                            timeZone: APP_TIME_ZONE,
                          }),
                        })}
                      </div>
                    </div>
                    <Badge
                      variant={
                        ticket.status === "pending"
                          ? "warning"
                          : ticket.status === "resolved"
                            ? "success"
                            : "default"
                      }
                    >
                      {t(ticket.status)}
                    </Badge>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </div>
  );
}
