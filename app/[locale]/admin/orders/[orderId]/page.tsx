import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { notFound } from "next/navigation";
import { requireOrdersStaff } from "@/lib/auth/staff";
import { getOrderForAdmin } from "@/features/orders/queries";
import { formatStripeAmount } from "@/lib/stripe/format-money";
import { OrderStatusBadge } from "@/components/orders/order-status-badge";
import { OrderDocumentLinks } from "@/components/orders/order-document-links";
import { PaymentChannelBadge } from "@/components/orders/payment-channel-badge";
import { OrderAccessBadge } from "@/components/orders/order-access-badge";
import { RetryEnrollmentButton } from "@/components/orders/retry-enrollment-button";
import { AdminPageHeader } from "@/components/admin/page-header";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime } from "@/lib/utils";

interface PageProps {
  params: { orderId: string };
}

export default async function AdminOrderDetailPage({ params }: PageProps) {
  await requireOrdersStaff();
  const t = await getTranslations("AdminOrders");
  const order = await getOrderForAdmin(params.orderId);
  if (!order) notFound();

  const isStripe = order.paymentChannel === "stripe";

  return (
    <div className="space-y-6">
      <AdminPageHeader
        backHref="/admin/orders"
        backLabel={t("backToOrders")}
        title={t("detailTitle")}
        description={
          <p className="font-mono text-xs text-[var(--admin-ink-muted)] opacity-80">{order.id}</p>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="bg-[var(--admin-surface)]">
          <CardHeader>
            <CardTitle>{t("summaryTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-[var(--admin-ink-muted)]">{t("paymentLabel")}</span>
              <OrderStatusBadge status={order.status} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[var(--admin-ink-muted)]">{t("accessLabelRow")}</span>
              <OrderAccessBadge access={order.access} />
            </div>
            {order.access === "missing" ? (
              <div className="rounded-sm border border-amber-200 bg-amber-50 p-3">
                <p className="mb-2 text-sm text-amber-950">{t("accessMissingCallout")}</p>
                <RetryEnrollmentButton orderId={order.id} />
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <span className="text-[var(--admin-ink-muted)]">{t("channelLabelRow")}</span>
              <PaymentChannelBadge channel={order.paymentChannel} />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[var(--admin-ink-muted)]">{t("amountLabel")}</span>
              <span className="font-semibold text-[var(--admin-ink)]">
                {formatStripeAmount(order.amountTotal, order.currency)}
              </span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[var(--admin-ink-muted)]">{t("createdLabel")}</span>
              <span>{formatDateTime(order.createdAt)}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-[var(--admin-ink-muted)]">{t("paidLabel")}</span>
              <span>{order.paidAt ? formatDateTime(order.paidAt) : "—"}</span>
            </div>
            {order.paymentReference ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[var(--admin-ink-muted)]">{t("referenceLabel")}</span>
                <span className="text-right font-medium text-[var(--admin-ink)]">
                  {order.paymentReference}
                </span>
              </div>
            ) : null}
            {order.createdByName || order.createdBy ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-[var(--admin-ink-muted)]">{t("recordedByLabel")}</span>
                <span className="text-right text-[var(--admin-ink)]">
                  {order.createdByName || order.createdBy}
                </span>
              </div>
            ) : null}
            <div className="flex items-center justify-between gap-3">
              <span className="text-[var(--admin-ink-muted)]">{t("itemLabel")}</span>
              <span className="text-right font-medium text-[var(--admin-ink)]">
                {order.courseTitle || order.groupName || "—"}
              </span>
            </div>
            {order.courseId ? (
              <div className="pt-1">
                <Link
                  href={`/admin/courses/${order.courseId}/edit`}
                  className="text-sm font-semibold text-[var(--admin-accent)] hover:text-[var(--admin-accent-hover)]"
                >
                  {t("openCourseBuilder")}
                </Link>
              </div>
            ) : null}
            {order.groupId ? (
              <div className="pt-1">
                <Link
                  href={`/admin/groups/${order.groupId}`}
                  className="text-sm font-semibold text-[var(--admin-accent)] hover:text-[var(--admin-accent-hover)]"
                >
                  {t("openBundle")}
                </Link>
              </div>
            ) : null}
            {order.enrollmentId ? (
              <div className="pt-1">
                <Link
                  href={`/admin/enrollments/${order.enrollmentId}`}
                  className="text-sm font-semibold text-[var(--admin-accent)] hover:text-[var(--admin-accent-hover)]"
                >
                  {t("openEnrollment")}
                </Link>
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="bg-[var(--admin-surface)]">
          <CardHeader>
            <CardTitle>{t("customerTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div>
              <div className="font-medium text-[var(--admin-ink)]">{order.userName || "—"}</div>
              <div className="text-[var(--admin-ink-muted)]">{order.userEmail}</div>
            </div>
            <div className="font-mono text-xs text-[var(--admin-ink-muted)] opacity-80">
              {order.userId}
            </div>
            <div>
              <Link
                href={`/admin/students/${order.userId}`}
                className="text-sm font-semibold text-[var(--admin-accent)] hover:text-[var(--admin-accent-hover)]"
              >
                {t("openStudentRecord")}
              </Link>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-[var(--admin-surface)] lg:col-span-2">
          <CardHeader>
            <CardTitle>
              {isStripe ? t("documentsStripeTitle") : t("documentsOfflineTitle")}
            </CardTitle>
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
                  <dt className="text-[var(--admin-ink-muted)]">{t("checkoutSessionLabel")}</dt>
                  <dd className="break-all font-mono text-xs">
                    {order.stripeCheckoutSessionId || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--admin-ink-muted)]">{t("paymentIntentLabel")}</dt>
                  <dd className="break-all font-mono text-xs">
                    {order.stripePaymentIntentId || "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[var(--admin-ink-muted)]">{t("invoiceLabel")}</dt>
                  <dd className="break-all font-mono text-xs">{order.stripeInvoiceId || "—"}</dd>
                </div>
                <div>
                  <dt className="text-[var(--admin-ink-muted)]">{t("priceLabel")}</dt>
                  <dd className="break-all font-mono text-xs">{order.stripePriceId || "—"}</dd>
                </div>
                <div>
                  <dt className="text-[var(--admin-ink-muted)]">{t("stripeCustomerLabel")}</dt>
                  <dd className="break-all font-mono text-xs">
                    {order.stripeCustomerId || "—"}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-[var(--admin-ink-muted)]">{t("offlineNoStripeNote")}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
