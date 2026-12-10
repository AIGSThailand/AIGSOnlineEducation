---
name: project-analysis
description: Maps the AIGS LMS stack, routes, schema locations, auth, and doc drift from the repository. Use when analyzing this project, onboarding, or running a read-only project review.
disable-model-invocation: true
---

# Project analysis

Read the repo. Do not invent versions, tables, or roles.

## Inspect

1. `package.json`, `mobile/package.json`, `tsconfig.json`, `supabase/config.toml`.
2. `app/[locale]/` and `app/api/` for routes. `features/` for domains.
3. `supabase/migrations/` for tables and enums. Later files override earlier ones.
4. `lib/auth/permissions.ts`, `lib/auth/staff.ts`, `middleware.ts`.
5. `rules.md` and `docs/`. Record where they disagree with code.

## Do not

- Edit files or run hosted SQL.
- Treat Milestone 1 docs as the current route tree.
- Follow `mobile/AGENTS.md` Expo Router guidance. Navigation is `mobile/App.tsx`.

## Report

```markdown
## Stack
## Critical modules
## Auth and roles
## Schema locations
## Doc drift
## Unverified
```

Every factual line names a path.
