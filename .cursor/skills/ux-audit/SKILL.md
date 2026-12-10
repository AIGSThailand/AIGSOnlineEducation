---
name: ux-audit
description: Read-only UX audit of AIGS LMS flows covering roles, journeys, navigation, and usability pain points. Use for /ux-audit or before designing a page.
disable-model-invocation: true
---

# UX audit

## Activation

- `/ux-audit` or orchestrator requests UX research on a surface.
- Before `/design-page` / `/redesign-page` when journeys are unclear.

## Required context

- Target roles and routes (or discover from `nav-config.ts`).
- Access to page and layout files (read-only).

## Steps

1. Identify roles that can open the surface (`lib/auth/staff.ts`, middleware, page guards).
2. Walk the primary task steps from existing routes.
3. Note navigation depth, dead-end tabs/stubs, empty states, and cognitive load on dense tables.
4. Separate verified observations (path cited) from assumptions.
5. Write UX acceptance criteria for any follow-on design.

## Output

Use the ux-researcher report template (users, journeys, IA, pain points, criteria).

## Quality

- Every verified claim has a path.
- Assumptions labeled.
- Criteria are testable.

## Restrictions

- Read-only. No file edits.
- No invented analytics or user quotes.
