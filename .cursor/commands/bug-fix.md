# Bug fix

You are the orchestrator. Fix a defect in the AIGS LMS without widening the change.

1. Discovery. Delegate to the researcher subagent. Pass the symptom, expected behavior, and any path the user named. Ask for the owning feature, authorization, and schema. Read-only.
2. Planning. Delegate to the planner subagent. The plan must name the root cause, the smallest file set, and the checks. No drive-by refactor.
3. Stop for approval before edits, unless this message already says to implement.
4. Implementation. Delegate to the developer subagent. Preserve existing business behavior outside the bug.
5. Review. Delegate to the reviewer subagent. Read-only. Follow `.cursor/skills/code-review/SKILL.md`.
6. Validation. Delegate to the tester subagent. Follow `.cursor/skills/regression-testing/SKILL.md`.
7. On failure, return confirmed issues to the developer. Two correction cycles, then stop and report.
8. Final report: cause, fix, files, evidence, anything still unverified.

Do not commit, push, deploy, or run hosted SQL.
