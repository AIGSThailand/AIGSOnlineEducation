# Review changes

Read-only review of the current working tree. Do not edit files, commit, or push.

1. Collect `git status` and `git diff`. If there is no diff, say so and stop.
2. Delegate to the reviewer subagent with that diff and `.cursor/skills/code-review/SKILL.md`.
3. If the diff includes `supabase/**/*.sql`, also have the reviewer follow `.cursor/skills/sql-optimization/SKILL.md`. Do not execute the SQL.
4. Delegate to the tester subagent with `.cursor/skills/regression-testing/SKILL.md` only when the user asked to run checks. Otherwise list the commands and leave them unrun.
5. Report verdict, confirmed issues, and evidence. Do not apply fixes. Offer to return issues to the developer if the user asks.
