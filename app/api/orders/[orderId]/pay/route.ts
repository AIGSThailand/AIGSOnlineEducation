import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/permissions";
import { getOrderForUser } from "@/features/orders/queries";
import { resumeOrderPayment } from "@/features/orders/resume-payment";

export const dynamic = "force-dynamic";

/**
 * GET /api/orders/[orderId]/pay
 * Continues Stripe Checkout for a pending / unpaid order (owner only).
 */
export async function GET(
  _req: Request,
  { params }: { params: { orderId: string } }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.redirect(new URL("/login?redirect=/student/orders", _req.url));
  }

  const order = await getOrderForUser(params.orderId, user.id);
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const result = await resumeOrderPayment({
    order,
    userId: user.id,
    userEmail: user.email,
  });

  if (!result.ok) {
    // Browser continue-payment uses full navigation — always return to the order page.
    const fallback = new URL(`/student/orders/${order.id}`, _req.url);
    if (result.alreadyPaid) {
      fallback.searchParams.set("pay", "already_paid");
      return NextResponse.redirect(fallback);
    }
    fallback.searchParams.set("pay_error", result.error || "Could not continue payment.");
    return NextResponse.redirect(fallback);
  }

  return NextResponse.redirect(result.url);
}
