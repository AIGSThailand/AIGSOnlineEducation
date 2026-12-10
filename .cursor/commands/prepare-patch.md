# Prepare patch

Read-only packaging of the current change. Do not edit files, commit, push, or deploy.

1. Run `git status`, `git diff`, and `git log -8 --oneline`.
2. Delegate to the reviewer subagent if the diff has not been reviewed in this conversation. Read-only.
3. Summarize user-visible behavior, migrations, env var **names**, and RLS impact.
4. Draft a commit message that matches recent log style. Do not create the commit.
5. List checks that ran and checks that did not. Do not mark unrun checks as passed.
6. State the remaining approval needed before commit or deploy.

If the working tree is clean, say so and do not invent a patch.
