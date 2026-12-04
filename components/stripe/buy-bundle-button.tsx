"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { CurrencyPicker } from "@/components/stripe/currency-picker";
import type { PublicPriceOption } from "@/lib/stripe/public-price";
import { CreditCard, Loader2 } from "lucide-react";

interface BuyBundleButtonProps {
  groupId: string;
  priceId?: string;
  currency?: string;
  currencies?: PublicPriceOption[];
  label?: string;
  className?: string;
}

export function BuyBundleButton({
  groupId,
  priceId,
  currency = "usd",
  currencies,
  label = "Buy bundle",
  className = "w-full",
}: BuyBundleButtonProps) {
  const options = useMemo(() => {
    if (currencies && currencies.length > 0) return currencies;
    return [{ currency: currency.toLowerCase(), unitAmount: 0, formatted: currency.toUpperCase() }];
  }, [currencies, currency]);

  const [selectedCurrency, setSelectedCurrency] = useState(options[0]?.currency || "usd");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const selected = options.find((o) => o.currency === selectedCurrency) || options[0];

  async function handleBuy() {
    try {
      setLoading(true);
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "payment",
          groupId,
          priceId: priceId || undefined,
          currency: selectedCurrency,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        if (res.status === 401) {
          router.push(`/login?redirect=/bundles/${groupId}`);
          return;
        }
        alert(data.error || "Failed to initiate payment");
        return;
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      alert("Something went wrong initiating checkout.");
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
      <Button onClick={handleBuy} disabled={loading} className={className} size="lg">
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
