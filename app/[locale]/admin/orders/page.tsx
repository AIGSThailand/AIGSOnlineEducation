import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { requireOrdersStaff } from "@/lib/auth/staff";
import { listOrdersForAdmin } from "@/features/orders/queries";
import type { OrderPaymentChannel, OrderStatus } from "@/features/orders/types";
import { formatStripeAmount } from "@/lib/stripe/format-money";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { OrderDocumentLinks } from "@/components/orders/order-document-links";
import { PaymentChannelBadge } from "@/components/orders/payment-channel-badge";
import { OrderAccessBadge } from "@/components/orders/order-access-badge";
import { AdminPageHeader } from "@/components/admin/page-header";
import { AdminFilterBar } from "@/components/admin/filter-bar";
import { AdminFilterPills } from "@/components/admin/filter-pills";
import { AdminDataTable } from "@/components/admin/data-table";
import { AdminPagination } from "@/components/admin/pagination";
import { AdminEmptyState } from "@/components/admin/empty-state";
import { AdminErrorState } from "@/components/admin/error-state";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { formatDateTime } from "@/lib/utils";

interface PageProps {
  searchParams?: {
    status?: string;
    channel?: string;
    access?: string;
    q?: string;
    from?: string;
    to?: string;
    page?: string;
  };
}

const STATUSES: Array<OrderStatus | "all"> = [
  "all",
  "paid",
  "pending",
  "refunded",
  "failed",
  "cancelled",
];

const CHANNELS: Array<OrderPaymentChannel | "all"> = [
  "all",
  "stripe",
  "cash",
  "bank_transfer",
  "card_pos",
  "other",
];

function hrefFor(params: Record<string, string | undefined>) {
  const sp = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value && value !== "all") sp.set(key, value);
  }
  const qs = sp.toString();
  return qs ? `/admin/orders?${qs}` : "/admin/orders";
}

export default async function AdminOrdersPage({ searchParams }: PageProps) {
  await requireOrdersStaff();
  const t = await getTranslations("AdminOrders");

  const statusParam = searchParams?.status;
  const status =
    statusParam && STATUSES.includes(statusParam as OrderStatus | "all")
      ? (statusParam as OrderStatus | "all")
      : "all";

  const channelParam = searchParams?.channel;
  const channel =
    channelParam && CHANNELS.includes(channelParam as OrderPaymentChannel | "all")
      ? (channelParam as OrderPaymentChannel | "all")
      : "all";

  const accessParam = searchParams?.access;
  const access =
    accessParam === "missing" || accessParam === "granted" ? accessParam : "all";

  const q = searchParams?.q?.trim() || "";
  const from = searchParams?.from?.trim() || "";
  const to = searchParams?.to?.trim() || "";
  const page = Math.max(1, Number(searchParams?.page || "1") || 1);

  const result = await listOrdersForAdmin({
    status,
    paymentChannel: channel,
    access,
    q,
    from,
    to,
    page,
  });

  const baseParams = {
    status: status === "all" ? undefined : status,
    channel: channel === "all" ? undefined : channel,
    access: access === "all" ? undefined : access,
    q: q || undefined,
    from: from || undefined,
    to: to || undefined,
  };

  const hasFilters =
    status !== "all" ||
    channel !== "all" ||
    access !== "all" ||
    !!q ||
    !!from ||
    !!to;

  const retryHref = hrefFor({ ...baseParams, page: page > 1 ? String(page) : undefined });

  const statusLabel = (s: OrderStatus | "all") => {
    switch (s) {
      case "all":
        return t("statusAll");
      case "paid":
        return t("statusPaid");
      case "pending":
        return t("statusPending");
      case "refunded":
        return t("statusRefunded");
      case "failed":
        return t("statusFailed");
      case "cancelled":
        return t("statusCancelled");
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={t("listTitle")}
        description={t("listDescription")}
        actions={
          <Link
            href="/admin/orders/new"
            className="inline-flex h-11 items-center justify-center rounded-sm bg-brand-600 px-4 text-sm font-bold text-white hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500"
          >
            {t("recordOffline")}
          </Link>
        }
      />

      <AdminFilterBar>
        <div className="sm:col-span-2 lg:col-span-2">
          <Label htmlFor="orders-q">{t("searchLabel")}</Label>
          <Input
            id="orders-q"
            name="q"
            defaultValue={q}
            placeholder={t("searchPlaceholder")}
          />
        </div>
        <div>
          <Label htmlFor="orders-channel">{t("channelLabel")}</Label>
          <Select id="orders-channel" name="channel" defaultValue={channel}>
            <option value="all">{t("channelAll")}</option>
            <option value="stripe">{t("channelStripe")}</option>
            <option value="cash">{t("channelCash")}</option>
            <option value="bank_transfer">{t("channelBankTransfer")}</option>
            <option value="card_pos">{t("channelCardPos")}</option>
            <option value="other">{t("channelOther")}</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="orders-access">{t("accessLabel")}</Label>
          <Select id="orders-access" name="access" defaultValue={access}>
            <option value="all">{t("accessAll")}</option>
            <option value="missing">{t("accessMissing")}</option>
            <option value="granted">{t("accessGranted")}</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="orders-from">{t("fromLabel")}</Label>
          <Input id="orders-from" name="from" type="date" defaultValue={from} />
        </div>
        <div>
          <Label htmlFor="orders-to">{t("toLabel")}</Label>
          <Input id="orders-to" name="to" type="date" defaultValue={to} />
        </div>
        {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
        <div className="flex items-end sm:col-span-2 lg:col-span-6">
          <Button type="submit" variant="secondary" className="w-full sm:w-auto">
            {t("applyFilters")}
          </Button>
        </div>
      </AdminFilterBar>

      <AdminFilterPills
        items={STATUSES.map((s) => ({
          label: statusLabel(s),
          href: hrefFor({ ...baseParams, status: s === "all" ? undefined : s, page: undefined }),
          active: status === s,
        }))}
      />

      {result.error ? (
        <AdminErrorState
          title={t("errorTitle")}
          description={t("errorDescription")}
          action={
            <Link
              href={retryHref}
              className="inline-flex text-sm font-semibold text-rose-900 underline hover:no-underline"
            >
              {t("errorRetry")}
            </Link>
          }
        />
      ) : (
        <AdminDataTable
          title={t("tableTitle", { count: result.total })}
          subtitle={t("tablePage", { page: result.page, totalPages: result.totalPages })}
          footer={
            <AdminPagination
              page={result.page}
              totalPages={result.totalPages}
              prevHref={hrefFor({ ...baseParams, page: String(result.page - 1) })}
              nextHref={hrefFor({ ...baseParams, page: String(result.page + 1) })}
              prevLabel={t("prevPage")}
              nextLabel={t("nextPage")}
            />
          }
        >
          <table className="w-full text-left text-sm text-[var(--admin-ink-muted)]">
            <thead className="border-b border-[var(--admin-border)] bg-[var(--admin-surface-muted)] text-xs font-semibold uppercase text-[var(--admin-ink-muted)]">
              <tr>
                <th className="px-6 py-3">{t("colDate")}</th>
                <th className="px-6 py-3">{t("colCustomer")}</th>
                <th className="px-6 py-3">{t("colItem")}</th>
                <th className="px-6 py-3">{t("colAmount")}</th>
                <th className="px-6 py-3">{t("colChannel")}</th>
                <th className="px-6 py-3">{t("colPayment")}</th>
                <th className="px-6 py-3">{t("colAccess")}</th>
                <th className="px-6 py-3">{t("colDocuments")}</th>
                <th className="px-6 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--admin-border)]">
              {result.rows.length === 0 ? (
                <tr>
                  <td colSpan={9}>
                    {hasFilters ? (
                      <AdminEmptyState
                        title={t("emptyFilteredTitle")}
                        action={
                          <Link
                            href="/admin/orders"
                            className="inline-block text-sm font-semibold text-[var(--admin-accent)] hover:text-[var(--admin-accent-hover)]"
                          >
                            {t("emptyFilteredAction")}
                          </Link>
                        }
                      />
                    ) : (
                      <AdminEmptyState
                        title={t("emptyTitle")}
                        description={t("emptyDescription")}
                        action={
                          <Link
                            href="/admin/orders/new"
                            className="inline-block text-sm font-semibold text-[var(--admin-accent)] hover:text-[var(--admin-accent-hover)]"
                          >
                            {t("emptyAction")}
                          </Link>
                        }
                      />
                    )}
                  </td>
                </tr>
              ) : (
                result.rows.map((order) => (
                  <tr
                    key={order.id}
                    className="hover:bg-[var(--admin-surface-muted)]/60"
                  >
                    <td className="px-6 py-4 text-[var(--admin-ink-muted)]">
                      {formatDateTime(order.createdAt)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-[var(--admin-ink)]">
                        {order.userName || "—"}
                      </div>
                      <div className="text-xs text-[var(--admin-ink-muted)]">{order.userEmail}</div>
                      {order.paymentReference ? (
                        <div className="text-xs text-[var(--admin-ink-muted)] opacity-80">
                          Ref: {order.paymentReference}
                        </div>
                      ) : null}
                    </td>
                    <td className="px-6 py-4">
                      {order.courseTitle || order.groupName || "—"}
                    </td>
                    <td className="px-6 py-4 font-medium text-[var(--admin-ink)]">
                      {formatStripeAmount(order.amountTotal, order.currency)}
                    </td>
                    <td className="px-6 py-4">
                      <PaymentChannelBadge channel={order.paymentChannel} />
                    </td>
                    <td className="px-6 py-4">
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td className="px-6 py-4">
                      <OrderAccessBadge access={order.access} />
                    </td>
                    <td className="px-6 py-4">
                      <OrderDocumentLinks
                        orderId={order.id}
                        status={order.status}
                        paymentChannel={order.paymentChannel}
                      />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="inline-flex min-h-11 items-center text-sm font-semibold text-[var(--admin-accent)] hover:text-[var(--admin-accent-hover)]"
                      >
                        {t("open")}
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </AdminDataTable>
      )}
    </div>
  );
}
