import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/permissions";
import { canManageOrders } from "@/lib/auth/staff";
import { getOrderForDocumentAccess } from "@/features/orders/queries";
import { resolveOrderDocumentLinks } from "@/lib/stripe/order-documents";

export const dynamic = "force-dynamic";

/**
 * GET /api/orders/[orderId]/receipt
 * Redirects to Stripe Charge receipt_url (owner or admin).
 */
export async function GET(
  _req: Request,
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
    return NextResponse.json({ error: "Receipt is only available for paid orders." }, { status: 400 });
  }
  if (order.paymentChannel !== "stripe" || !order.stripeCheckoutSessionId) {
    return NextResponse.json(
      { error: "Stripe receipts are only available for online Stripe payments." },
      { status: 400 }
    );
  }

  const links = await resolveOrderDocumentLinks({
    stripeCheckoutSessionId: order.stripeCheckoutSessionId,
    stripePaymentIntentId: order.stripePaymentIntentId,
    stripeInvoiceId: order.stripeInvoiceId,
  });

  if (!links.receiptUrl) {
    return NextResponse.json(
      { error: "Receipt is not available yet. Try again shortly or check your email." },
      { status: 404 }
    );
  }

  return NextResponse.redirect(links.receiptUrl);
}
