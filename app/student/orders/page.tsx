import Link from "next/link";
import { requireAuth } from "@/lib/auth/permissions";
import { listOrdersForUser } from "@/features/orders/queries";
import { formatStripeAmount } from "@/lib/stripe/format-money";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { OrderDocumentLinks } from "@/components/orders/order-document-links";
import { ContinuePaymentButton } from "@/components/orders/continue-payment-button";
import { OrderLearningCta } from "@/components/orders/order-learning-cta";
import { PaymentChannelBadge } from "@/components/orders/payment-channel-badge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

const UNPAID = new Set(["pending", "failed", "cancelled"]);

export default async function StudentOrdersPage() {
  const user = await requireAuth();
  const orders = await listOrdersForUser(user.id);
  const unpaidOrders = orders.filter(
    (order) => order.paymentChannel === "stripe" && UNPAID.has(order.status)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">My orders</h1>
        <p className="text-sm text-slate-500">
          Online and reception purchases. Continue unpaid Stripe checkouts, or open learning for
          paid orders.
        </p>
      </div>

      {unpaidOrders.length > 0 ? (
        <div className="rounded-sm border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          You have {unpaidOrders.length} unpaid order{unpaidOrders.length === 1 ? "" : "s"}. Finish
          payment to unlock access.
        </div>
      ) : null}

      {orders.length === 0 ? (
        <Card className="py-10 text-center">
          <CardContent>
            <p className="text-sm text-slate-600">No purchases yet.</p>
            <Link href="/courses" className="mt-4 inline-block">
              <Button variant="outline">Browse courses</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Card key={order.id} className="overflow-hidden">
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-slate-900">
                      {order.courseTitle || order.groupName || "Purchase"}
                    </h2>
                    <OrderStatusBadge status={order.status} />
                    <PaymentChannelBadge channel={order.paymentChannel} />
                  </div>
                  <p className="text-sm text-slate-500">
                    {formatStripeAmount(order.amountTotal, order.currency)} ·{" "}
                    {new Date(order.paidAt || order.createdAt).toLocaleString()}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <ContinuePaymentButton
                    orderId={order.id}
                    status={order.status}
                    paymentChannel={order.paymentChannel}
                  />
                  <OrderLearningCta
                    status={order.status}
                    courseId={order.courseId}
                    groupId={order.groupId}
                  />
                  <OrderDocumentLinks
                    orderId={order.id}
                    status={order.status}
                    paymentChannel={order.paymentChannel}
                  />
                  <Link href={`/student/orders/${order.id}`}>
                    <Button size="sm" variant="secondary">
                      Details
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
