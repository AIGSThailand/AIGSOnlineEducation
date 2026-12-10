import Link from "next/link";
import { requireOrdersStaff } from "@/lib/auth/staff";
import { listOrdersForAdmin } from "@/features/orders/queries";
import type { OrderPaymentChannel, OrderStatus } from "@/features/orders/types";
import { formatStripeAmount } from "@/lib/stripe/format-money";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { OrderDocumentLinks } from "@/components/orders/order-document-links";
import { PaymentChannelBadge } from "@/components/orders/payment-channel-badge";
import { OrderAccessBadge } from "@/components/orders/order-access-badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Orders</h1>
          <p className="text-sm text-slate-500">
            Stripe and offline payments. Access is separate from payment — use Retry enrollment when
            paid but access is missing.
          </p>
        </div>
        <Link href="/admin/orders/new">
          <Button type="button">Record offline payment</Button>
        </Link>
      </div>

      <form
        method="get"
        className="grid gap-3 rounded-sm border border-[var(--border)] bg-white p-4 sm:grid-cols-2 lg:grid-cols-6"
      >
        <div className="sm:col-span-2 lg:col-span-2">
          <Label htmlFor="orders-q">Search</Label>
          <Input
            id="orders-q"
            name="q"
            defaultValue={q}
            placeholder="Email, payment reference, or order id"
          />
        </div>
        <div>
          <Label htmlFor="orders-channel">Channel</Label>
          <Select id="orders-channel" name="channel" defaultValue={channel}>
            <option value="all">All channels</option>
            <option value="stripe">Stripe</option>
            <option value="cash">Cash</option>
            <option value="bank_transfer">Bank transfer</option>
            <option value="card_pos">Card (POS)</option>
            <option value="other">Other</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="orders-access">Access</Label>
          <Select id="orders-access" name="access" defaultValue={access}>
            <option value="all">All</option>
            <option value="missing">Missing (paid)</option>
            <option value="granted">Granted (paid)</option>
          </Select>
        </div>
        <div>
          <Label htmlFor="orders-from">From</Label>
          <Input id="orders-from" name="from" type="date" defaultValue={from} />
        </div>
        <div>
          <Label htmlFor="orders-to">To</Label>
          <Input id="orders-to" name="to" type="date" defaultValue={to} />
        </div>
        {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
        <div className="flex items-end sm:col-span-2 lg:col-span-6">
          <Button type="submit" variant="secondary">
            Apply filters
          </Button>
        </div>
      </form>

      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={hrefFor({ ...baseParams, status: s === "all" ? undefined : s, page: undefined })}
            className={`rounded-sm px-3 py-1.5 text-sm font-medium capitalize ${
              status === s
                ? "bg-brand-600 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {s}
          </Link>
        ))}
      </div>

      <Card className="overflow-hidden p-0">
        <CardHeader className="border-b border-slate-100 p-4">
          <CardTitle>
            Orders ({result.total})
            <span className="ml-2 text-sm font-normal text-slate-500">
              Page {result.page} of {result.totalPages}
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3">Date</th>
                  <th className="px-6 py-3">Customer</th>
                  <th className="px-6 py-3">Item</th>
                  <th className="px-6 py-3">Amount</th>
                  <th className="px-6 py-3">Channel</th>
                  <th className="px-6 py-3">Payment</th>
                  <th className="px-6 py-3">Access</th>
                  <th className="px-6 py-3">Documents</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {result.rows.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-6 py-8 text-center text-slate-500">
                      No orders match these filters.
                    </td>
                  </tr>
                ) : (
                  result.rows.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4 text-slate-500">
                        {new Date(order.createdAt).toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">
                          {order.userName || "—"}
                        </div>
                        <div className="text-xs text-slate-500">{order.userEmail}</div>
                        {order.paymentReference ? (
                          <div className="text-xs text-slate-400">Ref: {order.paymentReference}</div>
                        ) : null}
                      </td>
                      <td className="px-6 py-4">
                        {order.courseTitle || order.groupName || "—"}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">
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

          {result.totalPages > 1 ? (
            <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3 text-sm">
              {result.page > 1 ? (
                <Link
                  href={hrefFor({ ...baseParams, page: String(result.page - 1) })}
                  className="font-medium text-brand-600"
                >
                  ← Previous
                </Link>
              ) : (
                <span />
              )}
              {result.page < result.totalPages ? (
                <Link
                  href={hrefFor({ ...baseParams, page: String(result.page + 1) })}
                  className="font-medium text-brand-600"
                >
                  Next →
                </Link>
              ) : (
                <span />
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
