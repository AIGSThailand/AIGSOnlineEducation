# SQL review

Read-only review of SQL or a migration. Do not execute statements. Do not apply migrations. Do not edit files unless the user explicitly asks for an edit in the same request. This command itself does not authorize an edit.

1. Identify the migration or query. Read earlier migrations that create or alter the same tables.
2. Delegate to the reviewer subagent with `.cursor/skills/sql-optimization/SKILL.md`.
3. Check RLS, indexes, enum-value ordering, the orders unique constraint, and course-builder dual-write when those objects appear.
4. Report recommended SQL as text the user can approve. Do not run it.
5. Never recommend `DROP`, `TRUNCATE`, or `DELETE` against staging or production as something to run now.
