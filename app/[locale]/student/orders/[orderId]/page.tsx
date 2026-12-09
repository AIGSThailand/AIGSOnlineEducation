import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth/permissions";
import { getOrderForUser } from "@/features/orders/queries";
import { getCourseResumeCta } from "@/features/player/resume";
import { formatStripeAmount } from "@/lib/stripe/format-money";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { OrderDocumentLinks } from "@/components/orders/order-document-links";
import { ContinuePaymentButton } from "@/components/orders/continue-payment-button";
import { OrderLearningCta } from "@/components/orders/order-learning-cta";
import { PaymentChannelBadge } from "@/components/orders/payment-channel-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

interface PageProps {
  params: { orderId: string };
  searchParams?: {
    pay_error?: string;
    pay?: string;
  };
}

export default async function StudentOrderDetailPage({ params, searchParams }: PageProps) {
  const user = await requireAuth();
  const order = await getOrderForUser(params.orderId, user.id);
  if (!order) notFound();

  const payError = searchParams?.pay_error?.trim() || null;
  const alreadyPaidNotice = searchParams?.pay === "already_paid";
  const isStripe = order.paymentChannel === "stripe";
  const resumeCta =
    order.status === "paid" && order.courseId
      ? await getCourseResumeCta(order.courseId, user.id)
      : null;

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

      {payError ? (
        <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {payError}
        </p>
      ) : null}

      {order.status === "paid" || alreadyPaidNotice ? (
        <OrderLearningCta
          status="paid"
          courseId={order.courseId}
          groupId={order.groupId}
          courseTitle={order.courseTitle}
          groupName={order.groupName}
          size="md"
          showPaidBanner={alreadyPaidNotice}
          learnHref={resumeCta?.href}
          learnLabel={resumeCta?.label}
        />
      ) : null}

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
            <span className="text-slate-500">Payment</span>
            <PaymentChannelBadge channel={order.paymentChannel} />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Placed</span>
            <span>{new Date(order.createdAt).toLocaleString()}</span>
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="text-slate-500">Paid</span>
            <span>{order.paidAt ? new Date(order.paidAt).toLocaleString() : "—"}</span>
          </div>
          {order.paymentReference ? (
            <div className="flex items-center justify-between gap-3">
              <span className="text-slate-500">Reference</span>
              <span>{order.paymentReference}</span>
            </div>
          ) : null}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <ContinuePaymentButton
              orderId={order.id}
              status={order.status}
              paymentChannel={order.paymentChannel}
              size="md"
            />
            {order.status !== "paid" && order.courseId ? (
              <Link href={`/courses/${order.courseId}`}>
                <Button variant="outline" size="sm">
                  View course
                </Button>
              </Link>
            ) : null}
            {order.status !== "paid" && order.groupId ? (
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
          <CardTitle>{isStripe ? "Receipt & invoice" : "Payment record"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <OrderDocumentLinks
            orderId={order.id}
            status={order.status}
            paymentChannel={order.paymentChannel}
            size="md"
          />
          {isStripe ? (
            order.status === "paid" ? (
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
            )
          ) : (
            <p className="text-xs text-slate-500">
              This purchase was recorded at reception. Contact staff if you need a paper receipt.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
