# AIGS LMS design system

Living conventions for web UI. **Code is the source of truth** for shipped pixels. This document records verified conventions and points to machine-readable tokens.

Related: [`design-tokens.json`](./design-tokens.json) · [`component-library.md`](./component-library.md) · [`../design-system-figma.md`](../design-system-figma.md) · [`../../app/globals.css`](../../app/globals.css) · [`../../tailwind.config.ts`](../../tailwind.config.ts)

## Principles

1. Prefer semantic CSS variables (`--brand-primary`, `--surface`, `--text-primary`) over raw hex in components.
2. Reuse `components/ui/` before inventing another button, input, or dialog.
3. Public marketing chrome and the staff portal share brand reds but differ in shell (dark public header vs white portal sidebar).
4. In-app navigation must keep locale via `@/i18n/navigation`.
5. New user-visible strings must land in `messages/en.json`, `messages/th.json`, and `messages/zh.json` together.

## Brand and semantic color

See `design-tokens.json` and `app/globals.css` `:root`. Brand scale is `--aigs-50` … `--aigs-900` (historic WP red ~`#A01F23` at 600). Public chrome uses `--brand-chrome` (`#980e10`). Portal default background is `--background` (`#f8fafc`).

Tailwind maps `brand-*` to `--aigs-*`.

## Typography

- Body / UI: `font-sans` → Source Sans 3 (`--font-aigs-sans`).
- Display: `font-display` → Source Serif 4 (`--font-aigs-display`).
- Weight: controls often use `font-bold` / `font-semibold`; keep hierarchy obvious (one page title, supporting muted text via `--text-secondary` or `text-slate-500`).

## Spacing and radius

- Use Tailwind spacing (`gap-2`, `p-4`, `space-y-6`, …). Portal main: `p-4 sm:p-6 lg:p-8` (`components/layout/dashboard-shell.tsx`).
- Prefer `rounded-sm` on buttons and admin controls (`components/ui/button.tsx`). Larger media may use `rounded-lg`.

## Layout grid and breakpoints

- Tailwind defaults: `sm` 640, `md` 768, `lg` 1024, `xl` 1280.
- Staff sidebar: `hidden md:flex`, width `w-64` (`components/layout/sidebar.tsx`). Mobile: `MobileNav` below `md`.
- Dashboard cards: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`.
- Dense admin tables: wrap with `overflow-x-auto`.

## Navigation patterns

| Surface | Pattern | Path |
| --- | --- | --- |
| Public | Dark chrome header + locale switcher | `components/public/header/public-header.tsx` |
| Staff portal | Sidebar sections by role + header welcome | `components/layout/nav-config.ts`, `dashboard-shell.tsx` |
| Student | Translated `Nav` keys | `messages/*.json` + `nav-config.ts` `labelKey` |

Role allowlists for `/admin` paths: `lib/auth/staff.ts` (reception, registrar). Do not design nav items that bypass authorization.

## Controls

- **Button:** `components/ui/button.tsx` — variants `primary | secondary | outline | danger | ghost`; sizes `sm | md | lg`; `isLoading`.
- **Input / Label / Select:** `components/ui/input.tsx`, `label.tsx`, `select.tsx`.
- **Badge:** `components/ui/badge.tsx` — `default | success | warning | danger | outline`.
- **Alert:** `components/ui/alert.tsx`.
- **Dialog:** `components/ui/dialog.tsx`.
- Prefer these over raw `<button>` / `<select>` on new work. Align filter bars on list pages with the same primitives.

## Data tables

Verified pattern: bordered white card, uppercase small header row (`text-xs font-semibold uppercase text-slate-500`), `divide-y`, row hover `hover:bg-slate-50/50`, horizontal scroll wrapper. Examples: admin orders, students, enrollments.

## Cards and dashboards

- `components/ui/card.tsx` for panels.
- `components/layout/portal-page-header.tsx` for Student Dashboard, My Learning, Student Support, and standard Instructor and Admin pages. Keep the title, description, back link, and actions in the shared header. Course Builder uses its compact toolbar with the same surface and text tokens.
- Reuse `AdminFilterBar`, `AdminDataTable`, and `AdminEmptyState` for Instructor and Admin lists. Scope horizontal scrolling to the table so filters and page actions stay usable on smaller screens.
- Work-queue: clickable `StatCard` links (`components/dashboard/stat-card.tsx`) on `app/[locale]/admin/dashboard/page.tsx`. Linked cards should remain keyboard-focusable and visually afford click.

## Dialogs and notifications

- Dialogs: `components/ui/dialog.tsx`.
- Inline feedback: `Alert` variants; avoid silent failures on desk forms.

## States

| State | Expectation |
| --- | --- |
| Loading | Button `isLoading`; list pages may show simple text pending richer skeletons |
| Empty | Explicit message + recovery (clear filters / primary CTA) |
| Error | `Alert` variant error; keep copy actionable |
| Success | Short confirmation; prefer `router.refresh()` after mutations |

## Accessibility (WCAG 2.2 AA targets)

- Visible focus: base styles in `app/globals.css` for `a` / `button` / `summary`.
- Forms: associate `Label` `htmlFor` with control `id`.
- Do not nest interactive elements (`<a><button>`).
- Preserve keyboard access for menus (`aria-expanded`, Escape, focus trap on overlays when implementing).
- Do not rely on color alone for status (pair Badge text with variant).

## Verified vs proposed

| Status | Where |
| --- | --- |
| Verified in code | This file + `design-tokens.json` |
| Figma mirror | `docs/design-system-figma.md` |
| Proposed changes | `design-decisions.md` only until approved and implemented |

## Out of scope for this system

Mobile Expo UI (`mobile/`) follows its own screens under `mobile/src/screens/`. Do not assume web tokens apply 1:1 without a mobile pass.
