# Business rules

Verified from code and migrations on 10 December 2026. This is not a full policy manual. `rules.md` has the longer engineering rules. Where that file disagrees with the paths below, the code wins.

## Access and money

- An enrollment is access to a course. An order is the money record. They are different tables (`20261204000000_orders.sql`, `features/orders/README.md`).
- Stripe checkout creates a pending order, then a paid order and enrollment after fulfillment.
- Offline channels are `cash`, `bank_transfer`, `card_pos`, and `other` (`20261209000000_orders_offline_payment.sql`). Those orders are created paid and grant enrollment immediately.
- `enrollment_source` values in the Phase 2 migration are `manual`, `stripe`, `migration`, `group`, and `admin`.
- Students can read their own orders. Order writes stay on the service role (`20261204000000_orders.sql`). Reception can read orders through `can_manage_orders()` (`20261210010000_reception_registrar_rls.sql`).

## Roles

`user_role` is `admin`, `instructor`, `student`, `reception`, and `registrar`.

| Role | Verified capability |
| --- | --- |
| Admin | Admin portal. Order staff and student-record staff. |
| Reception | `/admin/dashboard`, `/admin/orders`. Not the rest of `/admin`. |
| Registrar | `/admin/dashboard`, `/admin/students`, `/admin/enrollments`. |
| Instructor | Assigned courses, not global admin. |
| Student | Own learning, orders, and profile. |

Server helpers live in `lib/auth/staff.ts`. Database helpers `can_manage_orders()` and `can_manage_student_records()` match those pairs. A screen that hides a button is not the authorization check.

## Content

- Published catalog content is readable according to RLS. Lesson content for enrolled students is a separate policy. Do not collapse those.
- Course Builder must keep legacy modules and Phase 2 sections on the same id. Do not copy module-local lesson order into `course_steps` unless `(course_id, parent step, sort_order)` is still free (`uq_course_step_order`).
- UI chrome is translated in English, Thai, and Simplified Chinese. Course titles and lesson HTML are not in that catalog (`docs/i18n.md`).
- Direct lesson videos render as `<video>`, not as an iframe (`rules.md`).

## Payments environment

Local and staging use Stripe test mode. Production uses live mode (`rules.md` section 40). Do not copy live Stripe ids into local seed data.

## Migration

LearnDash imports are explicit scripts, tested on staging before production (`rules.md` section 39). A script that exits 0 is not by itself a successful reconciliation. Do not drop `wordpress_*` ids as part of an unrelated change.

## Unverified

Hosted staging and production may not have every migration applied. This document does not confirm that. Staff business procedures beyond the allowlists above were not taken from an external policy source.
