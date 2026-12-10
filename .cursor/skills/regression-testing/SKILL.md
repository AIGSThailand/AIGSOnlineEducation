---
name: regression-testing
description: Chooses and runs existing AIGS npm scripts for lint, build, and domain checks. Use after an LMS change when validating regressions. Does not add a test framework or claim unrun scripts passed.
disable-model-invocation: true
---

# Regression testing

There is no Jest or Vitest script. Use the scripts that already exist.

## Always consider

- `npm run lint` for TypeScript and React changes.
- `npm run build` when routes, layouts, env validation, or Server Components change. Build is slow. Run it when the risk justifies it.

## Match the diff

| Area | Command |
| --- | --- |
| Lesson editor schema | `npm run test:lesson-editor-schema` |
| LearnDash parse, transform, questions | `npm run test:learndash-parse`, `test:learndash-transform`, `test:learndash-questions` |
| Media inventory, plan, rewrite | `npm run test:media-inventory`, `test:media-migrate-plan`, `test:media-rewrite` |
| Video embed or lesson preview | `npm run test:video-embed`, `test:lesson-preview` |
| Curriculum drag and drop | `npm run test:curriculum-dnd` |
| Email rendering | `npm run test:email-render` |
| Progress completion | `npm run test:progress-completion` |

CI (`.github/workflows/ci.yml`) runs lint, build, and the LearnDash, media, video, preview, and curriculum scripts. It does not run `test:email-render`, `test:progress-completion`, or `test:mailosaur-email`.

## Do not run

`supabase db reset`, `supabase db push`, `migrate:*`, `promote:*`, or Mailosaur (`test:mailosaur-email`) unless the user explicitly asks. Those hit a database or an external mailbox.

## Report

```markdown
## Commands
- command — passed | failed | not run — exit code

## Failures
## No script covers
```

A command not executed is `not run`, never `passed`.
