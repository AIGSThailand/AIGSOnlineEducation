# Review project

Read-only review of the AIGS LMS. Do not create, edit, or delete files. Do not run SQL, resets, commits, or deploys.

1. Delegate to the researcher and reviewer subagents in parallel. Both are read-only and must not edit the same or any files.
2. Researcher follows `.cursor/skills/project-analysis/SKILL.md` and maps stack, critical modules, auth, schema locations, and doc drift.
3. Reviewer follows `.cursor/skills/code-review/SKILL.md` and inspects auth, RLS, orders versus enrollments, and course-builder sync. It does not need a diff.
4. Merge their reports. Keep confirmed findings separate from guesses.
5. Report: architecture snapshot, confirmed risks, stale docs, and recommended next checks. Do not claim tests passed unless you ran them in this turn.
