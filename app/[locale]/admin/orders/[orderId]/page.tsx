import Link from "next/link";
import { notFound } from "next/navigation";
import { requireOrdersStaff } from "@/lib/auth/staff";
import { getOrderForAdmin } from "@/features/orders/queries";
import { formatStripeAmount } from "@/lib/stripe/format-money";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { OrderDocumentLinks } from "@/components/orders/order-document-links";
import { PaymentChannelBadge } from "@/components/orders/payment-channel-badge";
import { OrderAccessBadge } from "@/components/orders/order-access-badge";
import { RetryEnrollmentButton } from "@/components/orders/retry-enrollment-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface PageProps {
  params: { orderId: string };
}

export default async function AdminOrderDetailPage({ params }: PageProps) {
  await requireOrdersStaff();
  const order = await getOrderForAdmin(params.orderId);
  if (!order) notFound();

  const isStripe = order.paymentChannel === "stripe";

  return (
    <div className="space-y-6">
      <div>
        <Link href="/admin/orders" className="text-sm text-slate-500 hover:text-brand-700">
          ← Orders
        </Link>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">Order detail</h1>
        <p className="font-mono text-xs text-slate-400">{order.id}</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Payment</span>
              <OrderStatusBadge status={order.status} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Access</span>
              <OrderAccessBadge access={order.access} />
            </div>
            {order.access === "missing" ? (
              <div className="rounded-sm border border-amber-200 bg-amber-50 p-3">
                <p className="mb-2 text-sm text-amber-950">
                  Paid · Enrollment missing. Retry grants access without charging again.
                </p>
                <RetryEnrollmentButton orderId={order.id} />
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Channel</span>
              <PaymentChannelBadge channel={order.paymentChannel} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Amount</span>
              <span className="font-semibold text-slate-900">
                {formatStripeAmount(order.amountTotal, order.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Created</span>
              <span>{new Date(order.createdAt).toLocaleString()}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Paid</span>
              <span>{order.paidAt ? new Date(order.paidAt).toLocaleString() : "—"}</span>
            </div>
            {order.paymentReference ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Reference</span>
                <span className="text-right font-medium text-slate-900">
                  {order.paymentReference}
                </span>
              </div>
            ) : null}
            {order.createdByName || order.createdBy ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500">Recorded by</span>
                <span className="text-right text-slate-900">
                  {order.createdByName || order.createdBy}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Item</span>
              <span className="text-right font-medium text-slate-900">
                {order.courseTitle || order.groupName || "—"}
              </span>
            </div>
            {order.courseId ? (
              <div className="pt-1">
                <Link
                  href={`/admin/courses/${order.courseId}/edit`}
                  className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  Open course builder
                </Link>
              </div>
            ) : null}
            {order.groupId ? (
              <div className="pt-1">
                <Link
                  href={`/admin/groups/${order.groupId}`}
                  className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  Open bundle
                </Link>
              </div>
            ) : null}
            {order.enrollmentId ? (
              <div className="pt-1">
                <Link
                  href={`/admin/enrollments/${order.enrollmentId}`}
                  className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  Open enrollment
                </Link>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <div className="font-medium text-slate-900">{order.userName || "—"}</div>
              <div className="text-slate-500">{order.userEmail}</div>
            </div>
            <div className="font-mono text-xs text-slate-400">{order.userId}</div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{isStripe ? "Stripe & documents" : "Payment details"}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <OrderDocumentLinks
              orderId={order.id}
              status={order.status}
              paymentChannel={order.paymentChannel}
              size="md"
            />
            {isStripe ? (
              <dl className="grid gap-2 sm:grid-cols-2">
                <div>
                  <dt className="text-slate-500">Checkout session</dt>
                  <dd className="break-all font-mono text-xs">
                    {order.stripeCheckoutSessionId || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Payment intent</dt>
                  <dd className="break-all font-mono text-xs">
                    {order.stripePaymentIntentId || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Invoice</dt>
                  <dd className="break-all font-mono text-xs">{order.stripeInvoiceId || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Price</dt>
                  <dd className="break-all font-mono text-xs">{order.stripePriceId || "—"}</dd>
                </div>
                <div>
                  <dt className="text-slate-500">Customer</dt>
                  <dd className="break-all font-mono text-xs">
                    {order.stripeCustomerId || "—"}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-slate-500">
                Offline payment — no Stripe checkout session. Access was granted when this order was
                recorded.
              </p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
