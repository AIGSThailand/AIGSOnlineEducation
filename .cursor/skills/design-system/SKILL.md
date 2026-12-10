---
name: design-system
description: Documents or extends the AIGS LMS design system from verified CSS tokens and components. Use for /design-system or when adding tokens/components to docs/design.
disable-model-invocation: true
---

# Design system

## Activation

- `/design-system` or UI work needs token/component documentation.
- New shared visual pattern is about to be introduced.

## Required context

- `app/globals.css`, `tailwind.config.ts`, `docs/design/*`, `docs/design-system-figma.md`, `components/ui/`.

## Steps

1. Read current tokens and primitives from code (not memory).
2. Update `docs/design/design-tokens.json` / `design-system.md` / `component-library.md` only with verified values.
3. Log proposals in `design-decisions.md` before changing CSS.
4. Keep Figma doc (`docs/design-system-figma.md`) as a mirror reference; do not invent Figma variables that are not in code.

## Output

Updated design docs listing verified vs proposed items.

## Quality

- Hex/CSS names match code.
- Component map points to real files.
- Proposals are not presented as shipped.

## Restrictions

- Do not change `app/globals.css` or components unless a separate approved implementation task says so.
- Prefer documenting over expanding the palette.
