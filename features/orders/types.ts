export type OrderStatus = "pending" | "paid" | "refunded" | "failed" | "cancelled";

export type OrderPaymentChannel =
  | "stripe"
  | "cash"
  | "bank_transfer"
  | "card_pos"
  | "other";

export const OFFLINE_PAYMENT_CHANNELS = [
  "cash",
  "bank_transfer",
  "card_pos",
  "other",
] as const satisfies ReadonlyArray<Exclude<OrderPaymentChannel, "stripe">>;

export type OfflinePaymentChannel = (typeof OFFLINE_PAYMENT_CHANNELS)[number];

export type OrderRow = {
  id: string;
  user_id: string;
  course_id: string | null;
  group_id: string | null;
  enrollment_id: string | null;
  status: OrderStatus;
  currency: string;
  amount_total: number;
  stripe_checkout_session_id: string | null;
  stripe_payment_intent_id: string | null;
  stripe_customer_id: string | null;
  stripe_price_id: string | null;
  stripe_invoice_id: string | null;
  payment_channel: OrderPaymentChannel;
  payment_reference: string | null;
  created_by: string | null;
  paid_at: string | null;
  created_at: string;
  updated_at: string;
};
