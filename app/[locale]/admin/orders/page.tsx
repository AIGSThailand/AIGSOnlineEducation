import Link from "next/link";
import { requireAdmin } from "@/features/courses/permissions";
import { listOrdersForAdmin } from "@/features/orders/queries";
import type { OrderStatus } from "@/features/orders/types";
import { formatStripeAmount } from "@/lib/stripe/format-money";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { OrderDocumentLinks } from "@/components/orders/order-document-links";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

interface PageProps {
  searchParams?: { status?: string };
}

const STATUSES: Array<OrderStatus | "all"> = [
  "all",
  "paid",
  "pending",
  "refunded",
  "failed",
  "cancelled",
];

export default async function AdminOrdersPage({ searchParams }: PageProps) {
  await requireAdmin();
  const statusParam = searchParams?.status;
  const status =
    statusParam && STATUSES.includes(statusParam as OrderStatus | "all")
      ? (statusParam as OrderStatus | "all")
      : "all";

  const orders = await listOrdersForAdmin(status);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Orders</h1>
        <p className="text-sm text-slate-500">
          Stripe course and bundle purchases. Enrollment grants access; orders track payment.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={s === "all" ? "/admin/orders" : `/admin/orders?status=${s}`}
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
          <CardTitle>Orders ({orders.length})</CardTitle>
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
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">Documents</th>
                  <th className="px-6 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                      No orders in this view.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/50">
                      <td className="px-6 py-4 text-slate-500">
                        {new Date(order.createdAt).toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <div className="font-medium text-slate-900">
                          {order.userName || "—"}
                        </div>
                        <div className="text-xs text-slate-500">{order.userEmail}</div>
                      </td>
                      <td className="px-6 py-4">
                        {order.courseTitle || order.groupName || "—"}
                      </td>
                      <td className="px-6 py-4 font-medium text-slate-900">
                        {formatStripeAmount(order.amountTotal, order.currency)}
                      </td>
                      <td className="px-6 py-4">
                        <OrderStatusBadge status={order.status} />
                      </td>
                      <td className="px-6 py-4">
                        <OrderDocumentLinks orderId={order.id} status={order.status} />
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
        </CardContent>
      </Card>
    </div>
  );
}
