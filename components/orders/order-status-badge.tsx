import { Badge } from "@/components/ui/badge";
import type { OrderStatus } from "@/features/orders/types";

const TONE: Record<OrderStatus, string> = {
  pending: "bg-amber-50 text-amber-900 border-amber-200",
  paid: "bg-emerald-50 text-emerald-900 border-emerald-200",
  refunded: "bg-slate-100 text-slate-700 border-slate-200",
  failed: "bg-red-50 text-red-800 border-red-200",
  cancelled: "bg-slate-100 text-slate-600 border-slate-200",
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge variant="outline" className={`capitalize ${TONE[status] || ""}`}>
      {status}
    </Badge>
  );
}
