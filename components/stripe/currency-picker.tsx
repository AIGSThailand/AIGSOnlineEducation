"use client";

import type { PublicPriceOption } from "@/lib/stripe/public-price";

type CurrencyPickerProps = {
  options: PublicPriceOption[];
  value: string;
  onChange: (currency: string) => void;
  disabled?: boolean;
};

export function CurrencyPicker({ options, value, onChange, disabled }: CurrencyPickerProps) {
  if (options.length <= 1) return null;

  return (
    <label className="block space-y-1.5 text-sm text-[var(--text-secondary)]">
      <span className="font-medium text-[var(--text-primary)]">Currency</span>
      <select
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="min-h-11 w-full rounded-sm border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] disabled:opacity-60"
      >
        {options.map((option) => (
          <option key={option.currency} value={option.currency}>
            {option.formatted}
          </option>
        ))}
      </select>
    </label>
  );
}
