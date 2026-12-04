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
    if (result.alreadyPaid) {
      return NextResponse.redirect(new URL(`/student/orders/${order.id}`, _req.url));
    }
    return NextResponse.json({ error: result.error }, { status: result.status });
  }

  return NextResponse.redirect(result.url);
}
