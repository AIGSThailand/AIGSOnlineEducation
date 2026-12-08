export type OrderStatus = "pending" | "paid" | "refunded" | "failed" | "cancelled";

export type OrderRow = {
  id: string;
  user_id: string;
  course_id: string | null;
  group_id: string | null;
  enrollment_id: string | null;
  status: OrderStatus;
  currency: string;
  amount_total: number;
  stripe_checkout_session_id: string;
  stripe_payment_intent_id: string | null;
  stripe_customer_id: string | null;
  stripe_price_id: string | null;
  stripe_invoice_id: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};
