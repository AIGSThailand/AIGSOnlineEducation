---
name: sql-optimization
description: Reviews AIGS Supabase PostgreSQL 15 SQL for RLS, indexes, constraints, and migration safety. Use when reviewing a migration, a query, or SQL performance. Does not execute SQL.
disable-model-invocation: true
---

# SQL review

PostgreSQL 15 via Supabase. Read earlier migrations before commenting on a table. Do not execute SQL.

## Check

- Filters and joins used by the feature have an index. Do not add indexes that duplicate an existing one.
- RLS is enabled, with `USING` and `WITH CHECK` on writes. Policies should call the existing helpers (`is_admin`, `is_assigned_instructor`, `can_manage_orders`, `can_manage_student_records`) instead of copying role lists.
- New enum labels are added in a migration that commits before any statement uses them.
- `orders.stripe_checkout_session_id` remains a nullable UNIQUE constraint, not a partial unique index.
- `uq_course_step_order` stays unique on `(course_id, parent step, sort_order)`. Module lesson order stays module-local.
- No `DROP`, `TRUNCATE`, or `DELETE` presented as ready to run.
- Statements that lock or rewrite large tables are called out as needing a maintenance window. This review cannot see production row counts.

## Report

```markdown
## Statements reviewed
## Confirmed issues
## Safer rewrite
## Not executed
```

Put any rewritten SQL in the report only.
