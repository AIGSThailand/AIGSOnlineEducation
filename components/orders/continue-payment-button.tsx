"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ContinuePaymentButtonProps = {
  orderId: string;
  status: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

const RESUMABLE = new Set(["pending", "failed", "cancelled"]);

export function ContinuePaymentButton({
  orderId,
  status,
  size = "sm",
  className,
}: ContinuePaymentButtonProps) {
  const [loading, setLoading] = useState(false);

  if (!RESUMABLE.has(status)) return null;

  function handleContinue() {
    setLoading(true);
    // Full navigation so Stripe redirect cookies / session work reliably.
    // Failures redirect back to the order page with ?pay_error=.
    window.location.assign(`/api/orders/${orderId}/pay`);
  }

  return (
    <Button
      type="button"
      size={size}
      className={cn(className)}
      disabled={loading}
      onClick={handleContinue}
    >
      {loading ? (
        <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
      ) : (
        <CreditCard className="mr-1.5 h-3.5 w-3.5" />
      )}
      Continue payment
    </Button>
  );
}
