-- Store Stripe Invoice id when Checkout creates a post-payment invoice.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS stripe_invoice_id text;

CREATE INDEX IF NOT EXISTS idx_orders_stripe_invoice
  ON public.orders (stripe_invoice_id)
  WHERE stripe_invoice_id IS NOT NULL;

COMMENT ON COLUMN public.orders.stripe_invoice_id IS
  'Stripe Invoice id when Checkout invoice_creation is enabled; used for hosted invoice / PDF links.';
