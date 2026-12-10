import { Link } from "@/i18n/navigation";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { PaymentChannelBadge } from "@/components/orders/payment-channel-badge";
import { formatStripeAmount } from "@/lib/stripe/format-money";
import { formatDateTime } from "@/lib/utils";
import type { OrderListItem } from "@/features/orders/queries";

export function StudentOrdersPanel({ orders }: { orders: OrderListItem[] }) {
  if (orders.length === 0) {
    return (
      <p className="rounded-sm border border-[var(--border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
        No orders for this student.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-sm border border-[var(--border)] bg-white">
      <table className="w-full text-left text-sm text-slate-700">
        <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Created</th>
            <th className="px-4 py-3">Item</th>
            <th className="px-4 py-3">Amount</th>
            <th className="px-4 py-3">Channel</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {orders.map((order) => (
            <tr key={order.id} className="hover:bg-slate-50/50">
              <td className="px-4 py-3 text-slate-500">{formatDateTime(order.createdAt)}</td>
              <td className="px-4 py-3 font-medium text-slate-900">
                {order.courseTitle || order.groupName || "Order"}
              </td>
              <td className="px-4 py-3">
                {formatStripeAmount(order.amountTotal, order.currency)}
              </td>
              <td className="px-4 py-3">
                <PaymentChannelBadge channel={order.paymentChannel} />
              </td>
              <td className="px-4 py-3">
                <OrderStatusBadge status={order.status} />
              </td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={`/admin/orders/${order.id}`}
                  className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  Open
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
