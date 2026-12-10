"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CurrencyPicker } from "@/components/stripe/currency-picker";
import type { PublicPriceOption } from "@/lib/stripe/public-price";
import { CreditCard, Loader2 } from "lucide-react";

interface BuyCourseButtonProps {
  courseId: string;
  courseTitle: string;
  priceId?: string;
  amount?: number; // e.g. 199 for $199
  currency?: string;
  currencies?: PublicPriceOption[];
  label?: string;
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "primary" | "secondary" | "outline" | "ghost";
}

export function BuyCourseButton({
  courseId,
  courseTitle,
  priceId,
  amount,
  currency = "usd",
  currencies,
  label = "Enroll Now (One-Time Payment)",
  className = "w-full",
  size = "lg",
  variant = "primary",
}: BuyCourseButtonProps) {
  const options = useMemo(() => {
    if (currencies && currencies.length > 0) return currencies;
    return [{ currency: currency.toLowerCase(), unitAmount: 0, formatted: currency.toUpperCase() }];
  }, [currencies, currency]);

  const [selectedCurrency, setSelectedCurrency] = useState(options[0]?.currency || "usd");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  const selected = options.find((o) => o.currency === selectedCurrency) || options[0];

  async function handleBuy() {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "payment",
          courseId,
          courseTitle,
          priceId: priceId || undefined,
          amount: amount || undefined,
          currency: selectedCurrency,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          router.push(`/login?redirect=/courses/${courseId}`);
          return;
        }
        setError(data.error || "Failed to initiate payment.");
        return;
      }

      if (data.url) {
        window.location.href = data.url;
        return;
      }
      setError("Checkout did not return a payment link. Please try again.");
    } catch {
      setError("Something went wrong initiating checkout. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      <CurrencyPicker
        options={options}
        value={selectedCurrency}
        onChange={setSelectedCurrency}
        disabled={loading}
      />
      {options.length > 1 && selected ? (
        <p className="text-sm font-semibold text-[var(--text-primary)]">{selected.formatted}</p>
      ) : null}
      {error ? (
        <p className="rounded-sm bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        onClick={handleBuy}
        disabled={loading}
        variant={variant}
        size={size}
        className={className}
      >
        {loading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <CreditCard className="mr-2 h-4 w-4" />
        )}
        {label}
      </Button>
    </div>
  );
}
