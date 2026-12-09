import Link from "next/link";
import { CreditCard } from "lucide-react";
import type { OrderListItem } from "@/features/orders/queries";
import { formatStripeAmount } from "@/lib/stripe/format-money";
import { ContinuePaymentButton } from "@/components/orders/continue-payment-button";
import { Button } from "@/components/ui/button";

interface UnpaidOrdersCalloutProps {
  orders: OrderListItem[];
}

/** Dashboard reminder when the student has unfinished checkouts. */
export function UnpaidOrdersCallout({ orders }: UnpaidOrdersCalloutProps) {
  if (orders.length === 0) return null;

  const primary = orders[0];
  const extra = orders.length - 1;
  const title = primary.courseTitle || primary.groupName || "your purchase";

  return (
    <div
      className="rounded-sm border border-amber-200 bg-amber-50 px-4 py-4 sm:px-5"
      role="status"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex items-center gap-2 text-sm font-semibold text-amber-950">
            <CreditCard className="h-4 w-4 shrink-0" aria-hidden />
            Finish your payment
          </p>
          <p className="text-sm text-amber-900">
            Payment for <span className="font-medium">{title}</span>
            {primary.amountTotal > 0
              ? ` (${formatStripeAmount(primary.amountTotal, primary.currency)})`
              : ""}{" "}
            is not complete
            {extra > 0 ? ` · ${extra} more unpaid order${extra === 1 ? "" : "s"}` : ""}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <ContinuePaymentButton
            orderId={primary.id}
            status={primary.status}
            paymentChannel={primary.paymentChannel}
            size="sm"
          />
          <Link href={extra > 0 ? "/student/orders" : `/student/orders/${primary.id}`}>
            <Button type="button" size="sm" variant="outline">
              {extra > 0 ? "View orders" : "Order details"}
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
