# Read-only UX smoke — Admin dashboard

Date: 2026-12-10  
Surface: `app/[locale]/admin/dashboard/page.tsx` + `components/dashboard/stat-card.tsx`  
Method: code inspection only (no browser session in this pass).  
Purpose: validate the new UI/UX workflow can produce an evidence-based audit without editing application source.

## Users and goals

- Admin — see work queue + platform totals — verified in page role branches via `getStaffCapabilities()`.
- Reception — orders desk queue (Paid · no access) — verified `orders` capability branch.
- Registrar — expiring enrollments card — verified `studentRecords` branch.

## Verified observations

| Severity | Finding | Evidence |
| --- | --- | --- |
| Medium | Work-queue cards are wrapped in `next/link`, not `@/i18n/navigation` — locale prefix may drop for `th`/`zh` staff. | `dashboard/page.tsx` imports |
| Medium | `StatCard` has no hover/focus affordance when used as a link target — clickability is unclear. | `stat-card.tsx` |
| Low | Copy is hardcoded English (no message catalog). | page strings |
| Low | Zero-count cards still render as numbers with no “all clear” empty treatment. | page structure |
| Info | Role-scoped sections are a strong IA pattern (Needs attention vs Platform). | page |

## Assumptions

- Staff on Thai/Chinese locales use the portal — not verified with a live session.

## Unchecked

- Runtime screenshots, keyboard tab order, and viewport checks (browser not used this pass).

## UX acceptance criteria (if redesigned later)

1. Dashboard links preserve locale.
2. Linked stat cards show hover and visible focus.
3. When all attention counts are 0, an explicit all-clear message appears for that role.

## Completion

Ready for UI design if product prioritizes dashboard polish. No application files modified.
