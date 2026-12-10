# Redesign page

You are the orchestrator. Redesign an **existing** page with evidence of current UI. Do not modify application source until human design approval (and a separate implementation approval if needed).

1. Researcher maps the current page, components, and role access. Read-only.
2. UX researcher audits journeys and pain points (`.cursor/skills/ux-audit/SKILL.md`). Read-only.
3. Optionally capture or note before-state (browser tools if available; otherwise Unchecked).
4. UI designer writes a redesign spec + prototype under `docs/design/` only. Preserve auth and business logic.
5. Design reviewer reviews the proposal. Fail on Critical usability/a11y issues.
6. Stop for human design approval.
7. Only after approval, use `/new-feature` or developer pipeline to implement — do not silently start coding here unless this message already approves implementation.

Do not redesign unrelated pages in the same pass.
