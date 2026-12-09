import { Button } from "@/components/ui/button";
import { ExternalLink, FileText, Receipt } from "lucide-react";
import type { OrderPaymentChannel } from "@/features/orders/types";

type OrderDocumentLinksProps = {
  orderId: string;
  status: string;
  paymentChannel?: OrderPaymentChannel | null;
  size?: "sm" | "md";
};

export function OrderDocumentLinks({
  orderId,
  status,
  paymentChannel = "stripe",
  size = "sm",
}: OrderDocumentLinksProps) {
  if (status !== "paid") {
    return <span className="text-xs text-slate-400">—</span>;
  }

  if (paymentChannel !== "stripe") {
    return <span className="text-xs text-slate-500">Offline — no Stripe docs</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a href={`/api/orders/${orderId}/receipt`} target="_blank" rel="noopener noreferrer">
        <Button type="button" variant="outline" size={size}>
          <Receipt className="mr-1.5 h-3.5 w-3.5" />
          Receipt
          <ExternalLink className="ml-1.5 h-3 w-3 opacity-60" />
        </Button>
      </a>
      <a
        href={`/api/orders/${orderId}/invoice?format=pdf`}
        target="_blank"
        rel="noopener noreferrer"
      >
        <Button type="button" variant="outline" size={size}>
          <FileText className="mr-1.5 h-3.5 w-3.5" />
          Invoice PDF
          <ExternalLink className="ml-1.5 h-3 w-3 opacity-60" />
        </Button>
      </a>
    </div>
  );
}
