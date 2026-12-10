# Architecture

Verified from the repository on 10 December 2026. Migrations and source files override this note if they change.

## System

AIGS Online Education is a LearnDash replacement. The web app is a Next.js 14.2 App Router project at the repository root. Data, auth, and file storage are Supabase. PostgreSQL major version is 15 (`supabase/config.toml`). Payments are Stripe Checkout plus staff-recorded offline orders. The student mobile app is a separate Expo SDK 58 project in `mobile/`.

Web CI uses Node 20. The mobile `package.json` engines field asks for Node `^22.13.0 || ^24.3.0 || >=26.0.0`. One Node version is not shared.

## Web layout

| Path | Role |
| --- | --- |
| `app/[locale]/` | Pages. Locales are `en`, `th`, and `zh`. `en` has no URL prefix. |
| `app/api/` | Stripe, orders, media, certificates, auth callback. Not localized. |
| `app/auth/mobile/` | OAuth bridge for the mobile app. Not localized. |
| `components/ui/` | Shared primitives. Not a shadcn CLI install (`rules.md`). |
| `features/<domain>/` | Server actions, queries, Zod schemas, permissions. |
| `lib/supabase/` | Browser, server, middleware, and service-role clients. |
| `lib/auth/` | Session helpers, role redirects, reception and registrar allowlists. |
| `messages/` | `en.json`, `th.json`, `zh.json`. |
| `supabase/migrations/` | Schema source of truth. |

`middleware.ts` runs next-intl, then Supabase session refresh. Middleware is not the only authorization layer.

## Domains present in `features/`

Courses and course builder, curriculum, lessons, topics, quizzes, questions, player, progress, enrollments, orders, groups, certificates, announcements, support, email, media, users, students, settings, i18n, reports, notes, learning tools, lesson tutor, and LearnDash migration.

Some `features/*/README.md` files still say the feature is a stub. Open the TypeScript files before trusting the README.

## Mobile

`mobile/App.tsx` switches among login, my learning, course outline, lesson player, and quiz screens with React state. There is no `mobile/src/app/` route tree. `mobile/AGENTS.md` still tells agents to use Expo Router. Follow the code.

The web OAuth return path is `app/auth/mobile/page.tsx`.

## Compatibility constraints

- Course Builder dual-writes `modules` and `course_sections` with the same UUID, and keeps lessons aligned with `course_steps` (`features/courses/builder/sync.ts`).
- `lessons.sort_order` is module-local. `uq_course_step_order` is unique on `(course_id, parent step, sort_order)` (`20260901000000_phase2_learndash_schema.sql`). `rules.md` describes top-level steps as course-wide unique, which is the null-parent case of that index.
- `profiles`, `courses`, `lessons`, and `enrollments` keep `wordpress_*` ids (`20260831000000_initial_schema.sql`).
- Root TypeScript does not compile `mobile/` or `scripts/`.

## Critical paths

- Sign-in and role landing: `lib/auth/redirects.ts`. Admin, reception, and registrar land on `/admin/dashboard`. Instructors land on `/instructor/dashboard`. Students land on `/student/dashboard`.
- Staff limits: `lib/auth/staff.ts`.
- Checkout and webhook: `app/api/stripe/checkout/route.ts`, `app/api/stripe/webhook/route.ts`.
- Offline orders: `features/orders/`.
- Access: `features/enrollments/`.
- LearnDash import: `features/migration/learndash/` and the `migrate:learndash*` scripts. Those scripts are not part of CI.

## Documents that are behind the code

`README.md` still shows routes without `[locale]`. `PROJECT_STATUS.md` stops at Milestone 1 (31 August 2026). `docs/phase-2-schema.md` still says quizzes, certificates, and groups have no tables. `rules.md` section 7 lists only admin, instructor, and student. Use `docs/project-memory.md` for the drift list.
