# Primary user flows (verified routes)

Steps cite existing routes under `app/[locale]/`. Locale prefix omitted (`en` unprefixed; `th`/`zh` prefixed).

## Reception — record offline payment

1. Sign in → land `/admin/dashboard` (`lib/auth/redirects.ts`).
2. Open Orders or use dashboard “Paid · no access” when relevant.
3. `/admin/orders` → “Record offline payment” → `/admin/orders/new`.
4. Create or select student, choose course/bundle, channel, amount → fulfill.
5. Confirm order detail `/admin/orders/[orderId]`; retry enrollment if access missing.

## Registrar — extend student access

1. Sign in → `/admin/dashboard` (expiring enrollments card when counts load).
2. `/admin/students` → open Student Record `/admin/students/[userId]`.
3. Courses tab → Extend access (reason required for audit).
4. Or `/admin/enrollments?expiring=soon` for work queue.

## Admin — recover paid without access

1. Dashboard “Paid · no access” → `/admin/orders?status=paid&access=missing`.
2. Open order → Retry enrollment (no new charge).

## Student — continue learning

1. `/student/dashboard` or `/student/courses`.
2. Enter player via course routes under `/courses/[courseId]/…` when enrolled.
3. Certificates `/student/certificates`; support `/student/support`.

## Instructor — review learner progress

1. `/instructor/students` enrollment list.
2. Progress detail `/instructor/students/[enrollmentId]` or Student Record `/instructor/students/record/[userId]`.

## Flow gaps (verified)

- Exam Results tab has no backend flow (`components/students/student-exam-results-panel.tsx`).
- Reception has no Student Record path by allowlist (lookups stay on Orders).
- Admin support reply exists; registrar sees ticket list without inbox deep link by design.
