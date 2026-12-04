import { getStripe } from "@/lib/stripe/server";
import type Stripe from "stripe";

export type OrderDocumentLinks = {
  receiptUrl: string | null;
  invoiceUrl: string | null;
  invoicePdfUrl: string | null;
};

function paymentIntentIdOf(session: Stripe.Checkout.Session): string | null {
  return typeof session.payment_intent === "string"
    ? session.payment_intent
    : session.payment_intent?.id || null;
}

function invoiceIdOf(session: Stripe.Checkout.Session): string | null {
  return typeof session.invoice === "string"
    ? session.invoice
    : session.invoice?.id || null;
}

async function receiptUrlFromPaymentIntent(
  paymentIntentId: string | null | undefined
): Promise<string | null> {
  if (!paymentIntentId) return null;
  try {
    const pi = await getStripe().paymentIntents.retrieve(paymentIntentId, {
      expand: ["latest_charge"],
    });
    const charge = pi.latest_charge;
    if (charge && typeof charge !== "string") {
      return charge.receipt_url || null;
    }
    return null;
  } catch (err) {
    console.error("[Stripe] Failed to load receipt for payment intent:", err);
    return null;
  }
}

async function invoiceLinksFromId(
  invoiceId: string | null | undefined
): Promise<{ invoiceUrl: string | null; invoicePdfUrl: string | null }> {
  if (!invoiceId) return { invoiceUrl: null, invoicePdfUrl: null };
  try {
    const invoice = await getStripe().invoices.retrieve(invoiceId);
    return {
      invoiceUrl: invoice.hosted_invoice_url || null,
      invoicePdfUrl: invoice.invoice_pdf || null,
    };
  } catch (err) {
    console.error("[Stripe] Failed to load invoice:", err);
    return { invoiceUrl: null, invoicePdfUrl: null };
  }
}

/** Resolve live Stripe receipt + invoice URLs for an order. */
export async function resolveOrderDocumentLinks(params: {
  stripeCheckoutSessionId?: string | null;
  stripePaymentIntentId?: string | null;
  stripeInvoiceId?: string | null;
}): Promise<OrderDocumentLinks> {
  let paymentIntentId = params.stripePaymentIntentId || null;
  let invoiceId = params.stripeInvoiceId || null;

  if (params.stripeCheckoutSessionId && (!paymentIntentId || !invoiceId)) {
    try {
      const session = await getStripe().checkout.sessions.retrieve(
        params.stripeCheckoutSessionId
      );
      paymentIntentId = paymentIntentId || paymentIntentIdOf(session);
      invoiceId = invoiceId || invoiceIdOf(session);
    } catch (err) {
      console.error("[Stripe] Failed to load checkout session for documents:", err);
    }
  }

  const [receiptUrl, invoice] = await Promise.all([
    receiptUrlFromPaymentIntent(paymentIntentId),
    invoiceLinksFromId(invoiceId),
  ]);

  return {
    receiptUrl,
    invoiceUrl: invoice.invoiceUrl,
    invoicePdfUrl: invoice.invoicePdfUrl,
  };
}

export function invoiceIdFromCheckoutSession(
  session: Stripe.Checkout.Session
): string | null {
  return invoiceIdOf(session);
}
