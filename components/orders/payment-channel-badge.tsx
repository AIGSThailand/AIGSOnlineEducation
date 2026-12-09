import type { OrderPaymentChannel } from "@/features/orders/types";

const LABELS: Record<OrderPaymentChannel, string> = {
  stripe: "Stripe",
  cash: "Cash",
  bank_transfer: "Bank transfer",
  card_pos: "Card (POS)",
  other: "Other",
};

export function PaymentChannelBadge({ channel }: { channel: OrderPaymentChannel }) {
  const offline = channel !== "stripe";
  return (
    <span
      className={`inline-flex rounded-sm px-2 py-0.5 text-xs font-medium ${
        offline
          ? "bg-slate-100 text-slate-700"
          : "bg-indigo-50 text-indigo-700"
      }`}
    >
      {LABELS[channel] || channel}
    </span>
  );
}
