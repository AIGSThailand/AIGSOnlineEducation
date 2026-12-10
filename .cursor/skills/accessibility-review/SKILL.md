---
name: accessibility-review
description: Read-only accessibility review targeting WCAG 2.2 AA for AIGS LMS UI. Use for /accessibility-audit or design-reviewer checks.
disable-model-invocation: true
---

# Accessibility review

## Activation

- `/accessibility-audit` or design/code review of interactive UI.
- After implementing forms, menus, dialogs, or tables.

## Required context

- Target page/component paths.
- Optional browser snapshot or screenshot evidence.

## Steps

1. Check name, role, value for controls (labels, buttons, links).
2. Check focus visibility and keyboard order; flag nested interactives.
3. Check color-only status; ensure text/Badge labels exist.
4. Check heading order and table headers where present.
5. Classify Critical / High / Medium / Low with path evidence.
6. Do not claim browser a11y tools passed unless run.

## Output

```markdown
## Verdict
## Findings (severity, evidence, expected)
## Suggestions
## Unchecked
```

## Quality

- Critical issues block Pass.
- No false “passed” without execution.

## Restrictions

- Read-only.
- No production writes.
