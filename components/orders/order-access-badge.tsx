import { Badge } from "@/components/ui/badge";
import type { OrderAccessState } from "@/features/orders/queries";

export function OrderAccessBadge({ access }: { access: OrderAccessState }) {
  if (access === "granted") {
    return <Badge variant="success">Granted</Badge>;
  }
  if (access === "missing") {
    return <Badge variant="danger">Missing</Badge>;
  }
  return <span className="text-xs text-slate-400">—</span>;
}
