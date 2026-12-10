import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/permissions";
import { canManageOrders } from "@/lib/auth/staff";
import { getOrderForDocumentAccess } from "@/features/orders/queries";
import { resolveOrderDocumentLinks } from "@/lib/stripe/order-documents";

export const dynamic = "force-dynamic";

/**
 * GET /api/orders/[orderId]/invoice?format=pdf|hosted
 * Redirects to Stripe hosted invoice or PDF (owner or admin).
 */
export async function GET(
  req: Request,
  { params }: { params: { orderId: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const order = await getOrderForDocumentAccess(
    params.orderId,
    user.id,
    canManageOrders(user)
  );
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }
  if (order.status !== "paid") {
    return NextResponse.json({ error: "Invoice is only available for paid orders." }, { status: 400 });
  }
  if (order.paymentChannel !== "stripe" || !order.stripeCheckoutSessionId) {
    return NextResponse.json(
      { error: "Stripe invoices are only available for online Stripe payments." },
      { status: 400 }
    );
  }

  const links = await resolveOrderDocumentLinks({
    stripeCheckoutSessionId: order.stripeCheckoutSessionId,
    stripePaymentIntentId: order.stripePaymentIntentId,
    stripeInvoiceId: order.stripeInvoiceId,
  });

  const format = new URL(req.url).searchParams.get("format") || "hosted";
  const target =
    format === "pdf"
      ? links.invoicePdfUrl || links.invoiceUrl
      : links.invoiceUrl || links.invoicePdfUrl;

  if (!target) {
    return NextResponse.json(
      {
        error:
          "Invoice is not available for this order. Receipt may still be available. New checkouts create invoices automatically.",
      },
      { status: 404 }
    );
  }

  return NextResponse.redirect(target);
}
