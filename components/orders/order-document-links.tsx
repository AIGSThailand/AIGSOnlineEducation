import { ExternalLink, FileText, Receipt } from "lucide-react";
import type { OrderPaymentChannel } from "@/features/orders/types";
import { cn } from "@/lib/utils";

type OrderDocumentLinksProps = {
  orderId: string;
  status: string;
  paymentChannel?: OrderPaymentChannel | null;
  size?: "sm" | "md";
};

const outlineLinkBase =
  "inline-flex items-center justify-center font-bold rounded-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-500 border border-[var(--border-strong)] text-[var(--text-primary)] hover:bg-slate-50";

const sizeStyles = {
  sm: "h-8 px-3 text-xs",
  md: "h-11 px-4 text-sm",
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

  const linkClass = cn(outlineLinkBase, sizeStyles[size]);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <a
        href={`/api/orders/${orderId}/receipt`}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        <Receipt className="mr-1.5 h-3.5 w-3.5" />
        Receipt
        <ExternalLink className="ml-1.5 h-3 w-3 opacity-60" />
      </a>
      <a
        href={`/api/orders/${orderId}/invoice?format=pdf`}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        <FileText className="mr-1.5 h-3.5 w-3.5" />
        Invoice PDF
        <ExternalLink className="ml-1.5 h-3 w-3 opacity-60" />
      </a>
    </div>
  );
}
