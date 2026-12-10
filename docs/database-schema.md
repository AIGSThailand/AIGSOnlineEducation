# Database schema

PostgreSQL 15 (`supabase/config.toml` `db.major_version`). The column list is the migration chain under `supabase/migrations/`, applied in filename order. This page is an index, not a dump. Later migrations alter tables created earlier. `orders` is the clearest example.

Do not invent a column that is not in that chain. Do not edit an applied migration. Add a new file with `npm run db:migration:new`.

Local reset is `npm run supabase:reset`. That command is local only. Promotion to staging and production is described in `docs/database-migrations.md` and is not something an agent runs on its own.

## Enums verified in migrations

| Type | Values |
| --- | --- |
| `user_role` | `admin`, `instructor`, `student`, then `reception`, `registrar` |
| `order_status` | `pending`, `paid`, `refunded`, `failed`, `cancelled` |
| `order_payment_channel` | `stripe`, `cash`, `bank_transfer`, `card_pos`, `other` |
| `enrollment_source` | `manual`, `stripe`, `migration`, `group`, `admin` |
| `course_progression_type` | `linear`, `free_form` |

`ALTER TYPE ... ADD VALUE` cannot be used in the same migration as SQL that depends on the new label. Reception and registrar were added in `20261210000000_reception_registrar_roles.sql` before the RLS migration that references them.

## Tables by creating migration

Phase 1, `20260831000000_initial_schema.sql`:

`profiles`, `courses`, `course_instructors`, `modules`, `lessons`, `enrollments`, `lesson_progress`, `subscriptions`.

`profiles.wordpress_user_id`, `courses.wordpress_course_id`, `lessons.wordpress_lesson_id`, and `enrollments.wordpress_enrollment_id` are unique bigint legacy keys.

Phase 2, `20260901000000_phase2_learndash_schema.sql`:

`course_sections`, `topics`, `quizzes`, `course_steps`, `questions`, `question_options`, `quiz_questions`, `quiz_attempts`, `quiz_attempt_answers`, `groups`, `group_users`, `group_leaders`, `group_courses`, `certificate_templates`, `certificate_rules`, `earned_certificates`, `topic_progress`, `step_progress`.

Later `CREATE TABLE` migrations:

| Migration | Tables |
| --- | --- |
| `20260902160000_course_builder_phase1_foundation.sql` | `wordpress_migration_map` |
| `20260904120000_lesson_editor_phase1.sql` | `lesson_resources` |
| `20260910120000_admin_user_management.sql` | `admin_audit_events` |
| `20260911130000_announcements_support_settings.sql` | `platform_settings`, `announcements`, `support_tickets`, `support_messages` |
| `20260916110000_processed_stripe_events.sql` | `processed_stripe_events` |
| `20260916130000_auth_rate_limits.sql` | `auth_rate_limits` |
| `20260917010000_course_lesson_previews.sql` | `course_lesson_previews` |
| `20260928000000_email_system.sql` | `email_smtp_configs`, `email_templates`, `email_logs` |
| `20261001000000_private_lesson_notes.sql` | `lesson_notes` |
| `20261001010000_lesson_learning_tools.sql` | `lesson_bookmarks`, `lesson_questions` |
| `20261203000000_lesson_tutor_turns.sql` | `lesson_tutor_turns` |
| `20261204000000_orders.sql` | `orders` |

Other migrations add columns, policies, indexes, or enum values. Read them before changing a table.

## Rules that later SQL must keep

- `orders` stores money. `enrollments` stores access.
- `stripe_checkout_session_id` is nullable and unique as a table constraint, so offline rows can omit it and PostgREST `ON CONFLICT (stripe_checkout_session_id)` still works (`20261209000000_orders_offline_payment.sql`).
- Order writes are service-role. Select policy is `orders_select_own_or_staff`.
- New user-accessible tables enable RLS in the same migration.
- `uq_course_step_order` is unique on `(course_id, parent step, sort_order)`. Sibling steps under one parent cannot share an order. Nested steps under a different parent can.

## Not verified

Row counts, which migrations are applied on the hosted projects, and any object created outside this folder.
