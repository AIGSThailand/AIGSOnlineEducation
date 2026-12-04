"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CreditCard, Loader2 } from "lucide-react";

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

  async function handleContinue() {
    try {
      setLoading(true);
      // Full navigation so Stripe redirect cookies / session work reliably.
      window.location.href = `/api/orders/${orderId}/pay`;
    } catch {
      setLoading(false);
      alert("Could not continue payment. Please try again.");
    }
  }

  return (
    <Button
      type="button"
      size={size}
      className={className}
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
