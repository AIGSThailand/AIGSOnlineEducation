# Security audit

Read-only security audit. Do not edit application files, change policies, rotate keys, or print secret values.

1. Delegate to the researcher subagent for auth helpers, RLS helpers, Stripe webhook, order writes, and staff path allowlists.
2. Delegate to the reviewer subagent with `.cursor/skills/security-audit/SKILL.md`. It may run in parallel with research, then you reconcile both reports.
3. Classify findings as confirmed or unverified. Cite paths.
4. Report what to change later. Do not implement the fixes in this command.
5. Do not run hosted SQL or dump environment files.
