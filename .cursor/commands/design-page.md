# Design page

You are the orchestrator. Produce an **implementation-ready design spec** for a page or flow. Do not modify application source in this command.

1. Discovery. Delegate to the **researcher** (routes, components, auth). Read-only.
2. Constraints. Delegate to the **planner** if scope is unclear. Read-only. Show the plan if implementation might follow later.
3. UX. Delegate to the **ux-researcher**. Follow `.cursor/skills/ux-audit/SKILL.md`. Read-only.
4. UI. Delegate to the **ui-designer** to write under `docs/design/` only. Follow `.cursor/skills/ui-design/SKILL.md`.
5. Design review. Delegate to the **design-reviewer** on the spec. Read-only.
6. Stop for **human design approval** before any `app/` or `components/` edits.
7. Final report: spec paths, criteria, open risks. Do not implement unless the user already approved implementation in this message.

If the request is backend-only, say so and stop — this command is for UI.
