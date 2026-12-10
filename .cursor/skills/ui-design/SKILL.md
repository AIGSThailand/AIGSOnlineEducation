---
name: ui-design
description: Produces implementation-ready UI specs and isolated prototypes for AIGS LMS pages using the existing design system. Use when designing or redesigning a page after UX research.
disable-model-invocation: true
---

# UI design

## Activation

- User asks to design or redesign a page/flow.
- Orchestrator finished UX research and needs a spec before code.

## Required context

- Target route or component paths.
- UX research output (goals, criteria).
- `docs/design/design-system.md`, `design-tokens.json`, `component-library.md`.

## Steps

1. Read the current page and related `components/` patterns.
2. List reusable components and tokens that apply.
3. Specify layout, hierarchy, copy keys (en/th/zh), states, and breakpoints.
4. Write the spec under `docs/design/` (e.g. `docs/design/specs/<page>.md`) and optional prototype under `docs/design/prototypes/`.
5. Do not edit `app/` or production components.

## Output

Markdown spec with: goal, constraints, wireframe/structure, component mapping, states, responsive notes, i18n keys, open questions.

## Quality

- Maps to existing tokens/components.
- Includes empty/loading/error/success.
- Respects role allowlists.
- Dummy data only.

## Restrictions

- No application source edits.
- No new framework.
- No secrets or real PII.
