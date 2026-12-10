# Development workflow

How to use the Cursor agents in this repository. Application behavior is unchanged by agent configuration alone.

## Orchestrator

The main Cursor agent coordinates. Specialists live in `.cursor/agents/`.

### Engineering (default)

```text
Request → Researcher → Planner → your approval → Developer → Reviewer → Tester → report
```

### UI / UX (visible UI changes only)

```text
Request → Researcher → Planner (if needed)
        → UX researcher → UI designer (docs/design only)
        → Design reviewer → your design approval
        → Developer → Design reviewer (rendered) → Reviewer → Tester → report
```

Skip the UI/UX pipeline for backend-only, schema-only, or non-UI tasks.

Researcher, planner, reviewer, tester, ux-researcher, and design-reviewer are read-only (`readonly: true` where set). **Developer** is the only writer of application/schema code. **UI designer** may write only under `docs/design/` (specs/prototypes) before design approval.

Read-only agents may run together. Two agents do not edit the same file. Correction loops stop after two rounds unless you allow more.

For a one-line fix or a question, the main agent should do the work itself and say it skipped the pipeline.

Approval means you accept the plan (and for UI, the design spec) before application files, SQL, or non-design config change. A request that already says to implement counts as approval for engineering; design approval is still required before UI source changes unless you explicitly combine approvals.

## Agents

| Agent | Role | Writes |
| --- | --- | --- |
| researcher | Facts: routes, schema, RLS, docs | No |
| planner | File-level plan and risks | No |
| ux-researcher | Journeys, IA, UX criteria | No |
| ui-designer | Specs/prototypes under `docs/design/` | Design docs only |
| design-reviewer | Spec + rendered UI review | No |
| developer | Implements approved plan | Application/schema |
| reviewer | Code/security review | No |
| tester | Runs existing lint/build/tests | No |

## Commands

Type these in Cursor chat:

| Command | What it does | Writes code |
| --- | --- | --- |
| `/new-feature` | Research, plan, wait, implement, review, test | After you approve |
| `/bug-fix` | Same pipeline, smallest fix | After you approve |
| `/review-project` | Parallel read-only map of the repo | No |
| `/review-changes` | Review the current diff | No |
| `/security-audit` | Auth, RLS, Stripe, secrets | No |
| `/sql-review` | Review SQL without running it | No |
| `/prepare-patch` | Diff summary and a commit message draft | No |
| `/design-page` | UX + UI spec for a new/changed page | `docs/design/` only until design approval |
| `/redesign-page` | UX audit + redesign spec for an existing page | `docs/design/` only until design approval |
| `/ux-audit` | Read-only UX audit | No |
| `/ui-review` | Read-only design review (spec or rendered) | No |
| `/design-system` | Refresh design system docs from code | `docs/design/` docs |
| `/responsive-review` | Read-only viewport/layout review | No |
| `/accessibility-audit` | Read-only a11y review (WCAG 2.2 AA targets) | No |

Skills under `.cursor/skills/` are the checklists those commands load. They do not auto-run on every message (`disable-model-invocation: true`).

## Design documentation

Canonical living system: `docs/design/`. Figma alignment notes: `docs/design-system-figma.md`.

## Browser and visual validation

- Local app: `npm run dev` (Next.js default `http://localhost:3000`).
- Use Cursor browser / Design Mode when available on **local or authorized staging** only.
- For UI changes: before/after notes or screenshots when possible; check ~375 / ~768 / ~1280 widths; keyboard focus; empty/error states; do not claim unrun checks passed.
- Do not automate writes against production. No real PII in screenshots — use dummy data.

## Local commands

```bash
npm run dev
npm run lint
npm run build
npm run supabase:start
npm run supabase:reset
npm run db:migration:new -- describe_change
```

`supabase:reset` rebuilds the local database. Do not point it at a hosted project.

CI (`.github/workflows/ci.yml`) runs lint, build, and a subset of `test:*` scripts on Node 20. The mapping is in `.cursor/skills/regression-testing/SKILL.md`.

## Safety

Agents must not, unless your current message explicitly allows it:

- run SQL against staging or production
- run `DROP`, `TRUNCATE`, or `DELETE`
- delete existing files
- print secrets
- commit, push, or deploy
- change business behavior they were not asked to change
- claim a test passed when they did not run it
- redesign unrelated pages or introduce a new UI framework without approval

## Recommended Cursor permissions

These are recommendations. They are not installed as hooks.

- Allow read-only terminal use (`git status`, `git diff`, `npm run lint`) when you want agents to move without a prompt.
- Ask before `git commit`, `git push`, `supabase db push`, `supabase db reset`, `npm run migrate:*`, and any shell line that contains `DROP`, `TRUNCATE`, or `DELETE FROM`.
- Keep deploy and hosted Supabase actions on manual approval.

## Format notes

Rule files are `.cursor/rules/*.mdc`. Agents are `.cursor/agents/*.md`. Commands are plain `.cursor/commands/*.md`. Skills are `.cursor/skills/<name>/SKILL.md`. Those paths match the Cursor skills installed with this editor (`create-rule`, `create-subagent`, `create-skill`). `readonly: true` is honored by the installed agent loader; the create-subagent skill example does not show that field.
