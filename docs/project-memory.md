# Project memory

Confirmed decisions, constraints, and lessons. No credentials, customer records, or personal data. Captured 10 December 2026 from this repository.

## Decisions

- Web app stays on the Next.js 14 App Router at the repo root, with domain code in `features/` and shared infrastructure in `lib/`.
- Supabase PostgreSQL 15 is the system of record. Schema changes are new migration files. Production is not edited from the SQL editor as the normal path (`rules.md` section 37, `docs/database-migrations.md`).
- Authorization is session, then server helper, then RLS. UI checks do not count.
- Orders and enrollments stay separate. Stripe and offline desk payments both end in `orders`.
- Course Builder keeps the Phase 1 module/lesson rows and the Phase 2 section/step rows together (`features/courses/builder/sync.ts`).
- English, Thai, and Simplified Chinese ship together for UI chrome. Lesson HTML is not in `messages/`.
- Local and staging use Stripe test mode. Production uses live mode.
- The mobile student app is a separate Expo project and is excluded from the web `tsconfig.json`.
- UI/UX design work uses specialists under `.cursor/agents/` (`ux-researcher`, `ui-designer`, `design-reviewer`). Specs and prototypes live in `docs/design/` until human design approval; application UI is implemented by the developer only after that. Living tokens: `app/globals.css` + `docs/design/design-tokens.json`.
- Admin UX audit (2026-12-10): dashboard work-queue uses locale Links + StatCard hover; support `needs_attention`; order/ticket/enrollment → student record; Exam Results tab badged Soon; reports `requireAdmin`.
- Admin design-system Orders pilot (2026-12-10): `--admin-*` aliases; `components/admin/*` shells; Orders list/detail/new + `AdminOrders` i18n; portal-shell Source/Noto. Spec: `docs/design/specs/2026-12-10-admin-orders-pilot.md`.
- Students admin shells (2026-12-10): `/admin/students` list/record header adopt same shells + `AdminStudents` i18n; `listStudentsForStaff` returns `{ rows, error? }`; no pagination; domain panels unchanged.
- Course Builder switch guard sprint 1 (2026-12-10): never `setSelected` until leave allowed; `EditorFlushHandle` + Stay/Discard/Save-and-switch dialog; Discard clears lesson sessionStorage drafts. No layout redesign.
- Course Builder author workflow sprint 2 (2026-12-10): publish issue badges on curriculum rows; breadcrumb + last-saved Preview copy; taller lesson Content; Questions-first quiz tabs; no Question Bank.
- Course overview pattern (2026-12-10): public `/courses/[id]` hero fold (outcomes ≤3, level/study time, preview-primary CTA, collapsed teaser); columns `level` / `learning_outcomes` / `study_time_minutes`; `CourseOverview` i18n.

## Constraints

- Do not edit a migration after it has been applied. Fix forward.
- A new `user_role` or other enum label must be committed before SQL that uses it.
- `orders.stripe_checkout_session_id` must stay a nullable UNIQUE constraint. A partial unique index breaks PostgREST upsert conflict detection.
- Do not copy `lessons.sort_order` into `course_steps` unless `uq_course_step_order` (course, parent step, sort order) still has that slot free. `rules.md` calls top-level steps course-wide unique; that is the null-parent case.
- Do not import the service-role client into client components.
- Web CI is Node 20. Mobile's engines field is Node 22.13, 24.3, or 26 and newer.
- `npm test` does not exist. CI does not run `test:email-render`, `test:progress-completion`, or `test:mailosaur-email`.

## Lessons

- `rules.md` section 7, `README.md`, `PROJECT_STATUS.md`, and `docs/phase-2-schema.md` lag the code. Roles include reception and registrar. Quizzes, certificates, groups, announcements, and orders exist. Routes are under `app/[locale]/`.
- `features/orders/README.md` says admins read every order. The later policy is `orders_select_own_or_staff`, which includes reception.
- `mobile/AGENTS.md` says to use Expo Router and `src/app/`. The running navigator is `mobile/App.tsx` plus `mobile/src/screens/`.
- Several feature READMEs still say "stub" after implementation files were added. Read the TypeScript.
- Placeholder values in `.github/workflows/ci.yml` exist only so `lib/env` can load in CI. They are not an environment to copy.

## Open and unverified

- Whether every migration is applied on hosted staging and production.
- PostgreSQL minor version beyond major 15.
- Screen-level mobile behavior beyond the five screens imported by `mobile/App.tsx`.
- Any business rule that is not encoded in `lib/auth/staff.ts`, RLS, or the orders and enrollment features.
- Browser Design Mode / visual regression automation beyond manual Cursor browser use when available.
