import { cache } from "react";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe/server";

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

export type PublicPriceOption = {
  /** Lowercase ISO 4217 */
  currency: string;
  unitAmount: number;
  formatted: string;
};

export type PublicPriceDetails = {
  priceId: string;
  /** Default (base) currency, lowercase */
  currency: string;
  formatted: string;
  options: PublicPriceOption[];
};

function formatAmount(unitAmount: number, currencyUpper: string, locale = "en"): string {
  const divisor = ZERO_DECIMAL.has(currencyUpper) ? 1 : 100;
  // Lazy import avoided — mirror format-money Intl locale map.
  const intlLocale = locale === "th" ? "th-TH" : locale === "zh" ? "zh-CN" : "en-US";
  return new Intl.NumberFormat(intlLocale, {
    style: "currency",
    currency: currencyUpper,
    currencyDisplay: "code",
  }).format(unitAmount / divisor);
}

function collectOptions(price: Stripe.Price): PublicPriceOption[] {
  const options: PublicPriceOption[] = [];
  const seen = new Set<string>();

  const push = (currency: string, unitAmount: number | null | undefined) => {
    if (unitAmount == null || unitAmount < 0) return;
    const code = currency.toLowerCase();
    if (seen.has(code)) return;
    seen.add(code);
    options.push({
      currency: code,
      unitAmount,
      formatted: formatAmount(unitAmount, code.toUpperCase()),
    });
  };

  push(price.currency, price.unit_amount);

  const currencyOptions = price.currency_options;
  if (currencyOptions) {
    for (const [code, option] of Object.entries(currencyOptions)) {
      push(code, option?.unit_amount ?? null);
    }
  }

  return options.sort((a, b) => a.currency.localeCompare(b.currency));
}

/** Resolve public price + multi-currency options from Stripe. */
export const getPublicPriceDetails = cache(
  async (priceId?: string | null): Promise<PublicPriceDetails | null> => {
    if (!priceId) return null;
    try {
      const price = await getStripe().prices.retrieve(
        priceId,
        { expand: ["currency_options"] },
        { timeout: 5000, maxNetworkRetries: 0 }
      );

      if (
        !price.active ||
        price.type !== "one_time" ||
        price.billing_scheme !== "per_unit" ||
        price.unit_amount === null
      ) {
        return null;
      }

      const options = collectOptions(price);
      if (options.length === 0) return null;

      const defaultCurrency = price.currency.toLowerCase();
      const primary =
        options.find((o) => o.currency === defaultCurrency) || options[0];

      return {
        priceId: price.id,
        currency: defaultCurrency,
        formatted: primary.formatted,
        options,
      };
    } catch {
      return null;
    }
  }
);

/** Resolve only a formatted default price string for catalogs. */
export const getPublicPrice = cache(async (priceId?: string | null): Promise<string | null> => {
  const details = await getPublicPriceDetails(priceId);
  return details?.formatted ?? null;
});
