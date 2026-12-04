import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth/permissions";
import { getOrderForUser } from "@/features/orders/queries";
import { formatStripeAmount } from "@/lib/stripe/format-money";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { OrderDocumentLinks } from "@/components/orders/order-document-links";
import { ContinuePaymentButton } from "@/components/orders/continue-payment-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface PageProps {
  params: { orderId: string };
}

export default async function StudentOrderDetailPage({ params }: PageProps) {
  const user = await requireAuth();
  const order = await getOrderForUser(params.orderId, user.id);
  if (!order) notFound();

  return (
    <div className="space-y-6">
      <div>
        <Link href="/student/orders" className="text-sm text-slate-500 hover:text-brand-700">
          ← My orders
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          {order.courseTitle || order.groupName || "Order"}
        </h1>
        <p className="text-sm text-slate-500">
          {formatStripeAmount(order.amountTotal, order.currency)}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Order summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Status</span>
            <OrderStatusBadge status={order.status} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Placed</span>
            <span>{new Date(order.createdAt).toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Paid</span>
            <span>{order.paidAt ? new Date(order.paidAt).toLocaleString() : "—"}</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <ContinuePaymentButton orderId={order.id} status={order.status} size="md" />
            {order.courseId ? (
              <Link href={`/courses/${order.courseId}`}>
                <Button variant="outline" size="sm">
                  View course
                </Button>
              </Link>
            ) : null}
            {order.groupId ? (
              <Link href={`/bundles/${order.groupId}`}>
                <Button variant="outline" size="sm">
                  View bundle
                </Button>
              </Link>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Receipt &amp; invoice</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <OrderDocumentLinks orderId={order.id} status={order.status} size="md" />
          {order.status === "paid" ? (
            <p className="text-xs text-slate-500">
              Documents open on Stripe. Receipt links may ask you to confirm the email used at
              checkout if an old link expired.
            </p>
          ) : order.status === "pending" ||
            order.status === "failed" ||
            order.status === "cancelled" ? (
            <p className="text-xs text-slate-500">
              Payment is not complete. Use <span className="font-medium">Continue payment</span> to
              open Stripe Checkout again.
            </p>
          ) : (
            <p className="text-xs text-slate-500">
              Documents appear after the payment is marked paid.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
