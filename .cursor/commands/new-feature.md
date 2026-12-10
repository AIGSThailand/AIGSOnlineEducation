# New feature

You are the orchestrator. Build a new AIGS LMS feature without skipping research or approval.

1. Discovery. Delegate to the researcher subagent. Pass the feature request and ask for routes, features, tables, RLS, i18n, and docs. Read-only.
2. Planning. Delegate to the planner subagent with the research report. The planner must not edit files.
3. **If the feature changes visible UI:** run the UI/UX path before application UI edits — UX researcher → UI designer (`docs/design/` only) → design reviewer → **human design approval**. Skip this step for backend-only work.
4. Stop. Show the plan (and design spec if any) and wait for approval before any application, schema, or config edit. If this message already approves implementation (and design when UI is in scope), say so and continue.
5. Implementation. Delegate to the developer subagent with the approved plan. One writer. No commit, push, deploy, or hosted SQL.
6. Review. If UI changed, optionally design-reviewer on rendered UI (read-only). Always delegate to the reviewer subagent on the diff. Read-only. It follows `.cursor/skills/code-review/SKILL.md`.
7. Validation. Delegate to the tester subagent. It follows `.cursor/skills/regression-testing/SKILL.md`.
8. If review or testing fails, send only confirmed issues to the developer. Stop after two correction cycles unless the user allows more.
9. Final report: goal, files changed, migrations, checks with evidence, remaining risks.

Skip this pipeline only when the request is a trivial one-file change. Say that you skipped it.

Do not modify application files during discovery, planning, design, review, or testing. UI designer may write design docs under `docs/design/` only.
