---
name: responsive-review
description: Read-only responsive layout review for AIGS LMS pages across mobile, tablet, and desktop breakpoints. Use for /responsive-review or design-reviewer viewport checks.
disable-model-invocation: true
---

# Responsive review

## Activation

- `/responsive-review` or UI change that affects layout.
- Design reviewer post-implementation pass.

## Required context

- Target route and layout components.
- Breakpoints from Tailwind defaults / `docs/design/design-tokens.json`.
- Optional screenshots at ~375, ~768, ~1280 widths.

## Steps

1. Identify shell behavior (`md` sidebar vs mobile nav).
2. Check grids, padding, and table overflow patterns in code.
3. If browser tools are available, capture or inspect at representative widths; otherwise mark Unchecked.
4. Flag truncated CTAs, horizontal page scroll (not table scroll), overlapping controls.
5. Classify findings with severity and evidence.

## Output

```markdown
## Verdict
## Findings
## Suggestions
## Unchecked
```

## Quality

- Distinguish intentional table scroll from broken layout.
- Cite paths and viewport when known.

## Restrictions

- Read-only.
- Local/staging only for browser inspection.
