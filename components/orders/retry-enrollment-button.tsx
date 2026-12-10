"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { retryEnrollmentAction } from "@/features/orders/actions";
import { Loader2, RefreshCw } from "lucide-react";

export function RetryEnrollmentButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function onClick() {
    setError(null);
    setMessage(null);
    startTransition(async () => {
      const result = await retryEnrollmentAction(orderId);
      if (!result.success) {
        setError(result.error);
        return;
      }
      setMessage("Access granted. No payment was charged.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <Button type="button" size="sm" disabled={isPending} onClick={onClick}>
        {isPending ? (
          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
        ) : (
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
        )}
        Retry enrollment
      </Button>
      <p className="text-xs text-slate-500">
        Grants course or bundle access for this paid order. Does not charge the student again.
      </p>
      {error ? (
        <p className="text-sm text-rose-600" role="alert">
          {error}
        </p>
      ) : null}
      {message ? <p className="text-sm text-emerald-700">{message}</p> : null}
    </div>
  );
}
