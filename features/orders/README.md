# Orders domain

Purchase / money records for Stripe course and bundle checkout. **Enrollment** remains the access source of truth.

## Flow

1. `POST /api/stripe/checkout` creates a Checkout Session (optional `currency`) and a **pending** `orders` row.
2. Webhook `checkout.session.completed` (or success-page fulfill) marks the order **paid**, then creates/activates enrollment(s).

## Multi-currency

- Configure additional amounts on the Stripe Price via Dashboard **currency_options** (or API).
- Checkout accepts `currency` (ISO 4217, lowercase). Session uses that currency when the Price supports it.
- Buy buttons show a currency picker when the Price has more than one option.

## Admin & student UI

- Admin: `/admin/orders` (+ detail)
- Student: `/student/orders` (+ detail)
- Continue payment: `/api/orders/[orderId]/pay` — reuses an open Checkout Session, or creates a new one if expired (`pending` / `failed` / `cancelled`)
- Documents: `/api/orders/[orderId]/receipt` and `/api/orders/[orderId]/invoice` (owner or admin)
  - **Receipt** — Stripe Charge `receipt_url`
  - **Invoice PDF** — requires Checkout `invoice_creation` (enabled for new one-time checkouts)

## Table

- `orders.status`: `pending` | `paid` | `refunded` | `failed` | `cancelled`
- Unique on `stripe_checkout_session_id` (idempotent upserts)
- Optional `stripe_invoice_id` when Stripe creates a post-payment invoice
- RLS: students read own rows; admins read all; writes via service role only
