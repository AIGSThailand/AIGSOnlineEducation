# Responsive review

You are the orchestrator. Run a **read-only** responsive review.

1. Confirm target route and layout shell.
2. Delegate to the **design-reviewer** (or run the skill yourself) using `.cursor/skills/responsive-review/SKILL.md`.
3. Prefer viewport checks at ~375 (mobile), ~768 (tablet), ~1280 (desktop) via Cursor browser tools when available on local/staging.
4. Report layout findings with severity. Mark browser Unchecked if tools or a running app are unavailable.
5. Do not edit files. Do not use production for automated browsing writes.
