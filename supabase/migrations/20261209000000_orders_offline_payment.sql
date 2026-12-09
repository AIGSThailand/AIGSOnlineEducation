-- Offline / reception orders: money without a Stripe Checkout Session.

CREATE TYPE public.order_payment_channel AS ENUM (
  'stripe',
  'cash',
  'bank_transfer',
  'card_pos',
  'other'
);

ALTER TABLE public.orders
  ALTER COLUMN stripe_checkout_session_id DROP NOT NULL;

ALTER TABLE public.orders
  DROP CONSTRAINT uq_orders_stripe_checkout_session;

-- Nullable UNIQUE constraint (not a partial index): Postgres treats NULLs as distinct,
-- so many offline rows may have NULL session ids, while Stripe session ids stay unique.
-- A partial unique index would break PostgREST upsert ON CONFLICT (stripe_checkout_session_id)
-- inference — see https://www.postgresql.org/docs/current/sql-insert.html#SQL-ON-CONFLICT
ALTER TABLE public.orders
  ADD CONSTRAINT uq_orders_stripe_checkout_session UNIQUE (stripe_checkout_session_id);

ALTER TABLE public.orders
  ADD COLUMN payment_channel public.order_payment_channel NOT NULL DEFAULT 'stripe',
  ADD COLUMN payment_reference text,
  ADD COLUMN created_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_stripe_requires_session_chk CHECK (
    payment_channel <> 'stripe'
    OR stripe_checkout_session_id IS NOT NULL
  );

COMMENT ON TABLE public.orders IS
  'Purchase money records (Stripe checkout or offline/reception). Enrollment grants access.';

COMMENT ON COLUMN public.orders.payment_channel IS
  'How money was collected: stripe online, or offline desk channels.';

COMMENT ON COLUMN public.orders.payment_reference IS
  'Staff note: cash receipt no., bank slip id, POS auth, etc.';

COMMENT ON COLUMN public.orders.created_by IS
  'Admin who recorded an offline order (null for Stripe-created rows).';
