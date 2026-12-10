---
name: code-review
description: Reviews AIGS LMS diffs for correctness, authorization, i18n, course-builder dual-write, and order versus enrollment integrity. Use when reviewing changes or a pull request in this repository.
disable-model-invocation: true
---

# Code review

Read-only. Cite `path` and the behavior that is wrong.

## Check

- The change matches the request and stays inside existing feature folders.
- Server mutations check auth. Client role checks are UX only.
- Zod validates mutation input. No new `any` without a reason.
- UI routes use `@/i18n/navigation`. New strings exist in `messages/en.json`, `messages/th.json`, and `messages/zh.json`.
- Course structure writes update both legacy and Phase 2 rows when `features/courses/builder/sync.ts` is in the path.
- Money changes go to `orders`. Access changes go to `enrollments`.
- Reception and registrar stay on their allowlists in `lib/auth/staff.ts`.
- No secrets, service-role imports in client components, or disabled RLS.

## Verdict

`Pass` only with zero confirmed issues. Suggestions do not fail the review.

```markdown
## Verdict
## Confirmed issues
## Suggestions
## Unchecked
```
