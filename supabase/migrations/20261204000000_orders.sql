-- Course / bundle purchase orders (money) — separate from enrollments (access).

CREATE TYPE public.order_status AS ENUM (
  'pending',
  'paid',
  'refunded',
  'failed',
  'cancelled'
);

CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  course_id uuid REFERENCES public.courses(id) ON DELETE SET NULL,
  group_id uuid REFERENCES public.groups(id) ON DELETE SET NULL,
  enrollment_id uuid REFERENCES public.enrollments(id) ON DELETE SET NULL,
  status public.order_status NOT NULL DEFAULT 'pending',
  currency text NOT NULL CHECK (char_length(currency) = 3),
  amount_total integer NOT NULL DEFAULT 0 CHECK (amount_total >= 0),
  stripe_checkout_session_id text NOT NULL,
  stripe_payment_intent_id text,
  stripe_customer_id text,
  stripe_price_id text,
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT uq_orders_stripe_checkout_session UNIQUE (stripe_checkout_session_id),
  CONSTRAINT orders_course_or_group_chk CHECK (
    course_id IS NOT NULL OR group_id IS NOT NULL
  )
);

CREATE INDEX idx_orders_user_created ON public.orders (user_id, created_at DESC);
CREATE INDEX idx_orders_status ON public.orders (status);
CREATE INDEX idx_orders_course ON public.orders (course_id) WHERE course_id IS NOT NULL;
CREATE INDEX idx_orders_group ON public.orders (group_id) WHERE group_id IS NOT NULL;
CREATE INDEX idx_orders_payment_intent ON public.orders (stripe_payment_intent_id)
  WHERE stripe_payment_intent_id IS NOT NULL;

COMMENT ON TABLE public.orders IS
  'Stripe purchase records. Enrollment grants access; orders track money.';

CREATE TRIGGER trg_orders_updated_at
  BEFORE UPDATE ON public.orders
  FOR EACH ROW
  EXECUTE FUNCTION public.set_current_timestamp_updated_at();

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.orders FROM anon;
GRANT SELECT ON public.orders TO authenticated;

CREATE POLICY orders_select_own_or_admin ON public.orders
FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.is_admin()
);

-- Writes go through service role (checkout API + Stripe webhook).
