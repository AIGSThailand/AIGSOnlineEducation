# Orders domain

Purchase / money records for course and bundle sales. **Enrollment** remains the access source of truth.

## Channels

| Channel | How created | Access |
| --- | --- | --- |
| **stripe** | Student Checkout Session → pending order → webhook/fulfill → paid | `enrollment_source = stripe` |
| **cash / bank_transfer / card_pos / other** | Admin “Record offline payment” | Immediate paid order + `enrollment_source = admin` |

## Stripe flow

1. `POST /api/stripe/checkout` creates a Checkout Session (optional `currency`) and a **pending** `orders` row (`payment_channel = stripe`).
2. Webhook `checkout.session.completed` (or success-page fulfill) marks the order **paid**, then creates/activates enrollment(s).

## Offline / reception flow

1. Admin opens `/admin/orders/new`.
2. Chooses **Existing student** or **New student** (email + optional name → invite + profile).
3. Selects course or bundle, amount, and payment method.
4. `createOfflineOrderAction` ensures the student, inserts a **paid** order (no Stripe session), and grants enrollment immediately.

If the email already exists when creating a new student, the existing profile is reused (or staff are asked to pick them from Existing). New accounts receive a Supabase invite email to set a password. Free access stays on self-enroll / group member add.

## Multi-currency (Stripe)

- Configure additional amounts on the Stripe Price via Dashboard **currency_options** (or API).
- Checkout accepts `currency` (ISO 4217, lowercase). Session uses that currency when the Price supports it.
- Offline form prefills from the linked Stripe Price when available; staff can edit the amount.

## Admin & student UI

- Admin: `/admin/orders` (search email/reference, channel, date, access, pagination), `/admin/orders/new`, detail
- Access column: paid orders show **Granted** / **Missing**; **Retry enrollment** grants access without charging again
- Student: `/student/orders` (+ detail)
- Continue payment: `/api/orders/[orderId]/pay` — Stripe unpaid orders only
- Documents: `/api/orders/[orderId]/receipt` and `/api/orders/[orderId]/invoice` — Stripe paid orders only

## Table

- `orders.status`: `pending` | `paid` | `refunded` | `failed` | `cancelled`
- `orders.payment_channel`: `stripe` | `cash` | `bank_transfer` | `card_pos` | `other`
- `stripe_checkout_session_id` nullable UNIQUE constraint (multiple NULLs allowed for offline; required when channel is `stripe`). Use a constraint—not a partial unique index—so PostgREST `ON CONFLICT (stripe_checkout_session_id)` still works.
- Optional `payment_reference`, `created_by` for offline audit
- RLS: students read own rows; admins read all; writes via service role only
