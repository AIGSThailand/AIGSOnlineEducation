-- If 20261209000000 created a partial unique INDEX, replace it with a UNIQUE CONSTRAINT
-- so Stripe upserts keep working: ON CONFLICT (stripe_checkout_session_id).
-- Partial indexes require ON CONFLICT (... ) WHERE <predicate>, which PostgREST does not send.

DROP INDEX IF EXISTS public.uq_orders_stripe_checkout_session;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'uq_orders_stripe_checkout_session'
      AND conrelid = 'public.orders'::regclass
  ) THEN
    ALTER TABLE public.orders
      ADD CONSTRAINT uq_orders_stripe_checkout_session UNIQUE (stripe_checkout_session_id);
  END IF;
END $$;
