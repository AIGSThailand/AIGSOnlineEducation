# Component library map

Maps reusable UI to files. Prefer these before creating new primitives.

## Shared primitives (`components/ui/`)

| Component | File | Notes |
| --- | --- | --- |
| Button | `components/ui/button.tsx` | primary, secondary, outline, danger, ghost |
| Input | `components/ui/input.tsx` | |
| Label | `components/ui/label.tsx` | |
| Select | `components/ui/select.tsx` | |
| Badge | `components/ui/badge.tsx` | success, warning, danger, outline |
| Alert | `components/ui/alert.tsx` | |
| Card | `components/ui/card.tsx` | CardHeader, CardTitle, CardContent |
| Dialog | `components/ui/dialog.tsx` | |
| Textarea | `components/ui/textarea.tsx` | |
| Checkbox | `components/ui/checkbox.tsx` | when present |
| Switch | `components/ui/switch.tsx` | when present |

## Layout chrome

| Piece | File |
| --- | --- |
| Dashboard shell | `components/layout/dashboard-shell.tsx` |
| Sidebar | `components/layout/sidebar.tsx` |
| Header | `components/layout/header.tsx` |
| Mobile nav | `components/layout/mobile-nav.tsx` |
| Nav config | `components/layout/nav-config.ts` |
| User menu | `components/layout/user-menu.tsx` |
| Nav badge | `components/layout/nav-badge.tsx` |

## Public marketing

| Piece | File | Notes |
| --- | --- | --- |
| Header | `components/public/header/public-header.tsx` | |
| Footer | `components/public/footer/public-footer.tsx` | |
| Brand logo | `components/public/brand-logo.tsx` | |
| Public button | `components/public/public-button.tsx` | |
| Course overview / detail | `components/courses/course-detail-page.tsx` | Brand hero fold (meta, ≤3 outcomes, on-hero CTA Links, collapsed teaser). Helpers: `features/courses/overview-meta.ts`. Spec: [`specs/2026-12-10-course-overview-pattern.md`](./specs/2026-12-10-course-overview-pattern.md). |
| Course contents nav | `components/courses/course-contents-nav.tsx` | Optional Outcomes jump when outcomes render. |

## Staff domain UI (examples)

| Domain | Paths |
| --- | --- |
| Dashboard | `components/dashboard/stat-card.tsx` |
| Orders | `components/orders/*` |
| Students / Student Record | `components/students/*` |
| Progress / enrollments | `components/progress/*` |
| Admin users / settings | `components/admin/invite-user-form.tsx`, `user-role-select.tsx`, … (existing domain forms) |

## Admin chrome shells

Orders pilot + Students follow-up. Spec: [`specs/2026-12-10-admin-orders-pilot.md`](./specs/2026-12-10-admin-orders-pilot.md).  
Status: **shipped** for Orders and Students list/record header.

| Component | Planned file | Job |
| --- | --- | --- |
| `AdminPageHeader` | `components/admin/page-header.tsx` | Title, blurb, back link, actions |
| `AdminFilterBar` | `components/admin/filter-bar.tsx` | GET filter layout shell |
| `AdminFilterPills` | `components/admin/filter-pills.tsx` | Status chip row |
| `AdminDataTable` | `components/admin/data-table.tsx` | Card + scroll + thead chrome |
| `AdminPagination` | `components/admin/pagination.tsx` | Prev/next, query-preserving |
| `AdminEmptyState` | `components/admin/empty-state.tsx` | Empty + recovery action |
| `AdminErrorState` | `components/admin/error-state.tsx` | List/query failure ≠ empty |

Consumers: `/admin/orders` (list / detail / new); `/admin/students` list + record header (no pagination yet). Domain tabs/panels stay in `components/students/*`.

## Gaps (verified)

- Admin nav labels lack `labelKey` / message catalog coverage (student nav has keys); Orders chrome keys land via `AdminOrders` in the pilot.
- Some list filters use raw HTML controls instead of `components/ui/*` (Orders pilot keeps ui Select/Input).
- Exam Results panel is a stub tab: `components/students/student-exam-results-panel.tsx`.

Document new reusable components here when they ship; flip shell rows from planned → verified after implementation.
