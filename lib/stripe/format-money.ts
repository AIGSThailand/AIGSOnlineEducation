import { toIntlLocale } from "@/i18n/routing";

const ZERO_DECIMAL = new Set([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "JPY",
  "KMF",
  "KRW",
  "MGA",
  "PYG",
  "RWF",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF",
]);

/** Format Stripe amount_total (smallest currency unit) for display. */
export function formatStripeAmount(
  amountTotal: number,
  currency: string,
  locale: string = "en"
): string {
  const code = currency.toUpperCase();
  const divisor = ZERO_DECIMAL.has(code) ? 1 : 100;
  return new Intl.NumberFormat(toIntlLocale(locale), {
    style: "currency",
    currency: code,
    currencyDisplay: "code",
  }).format(amountTotal / divisor);
}
