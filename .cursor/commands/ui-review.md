# UI review

You are the orchestrator. Run a **read-only** design review of a spec or implemented page.

1. Identify whether the target is a `docs/design/` spec (pre-implementation) or a live route/components (post-implementation).
2. Delegate to the **design-reviewer**. Use `.cursor/skills/accessibility-review/SKILL.md` and `.cursor/skills/responsive-review/SKILL.md` when those areas apply.
3. If browser/Design Mode is available, inspect the rendered page on local (`npm run dev` → typically `http://localhost:3000`) or authorized staging only. Capture evidence notes. If unavailable, mark Unchecked.
4. Publish verdict, severity-classified findings, suggestions.
5. Do not edit files. Do not approve Critical unresolved a11y/usability issues.
