# Design decisions log

Record **proposed** and **accepted** design changes separately from verified conventions in `design-system.md`.

Format:

```text
## YYYY-MM-DD — Title
Status: Proposed | Accepted | Rejected | Superseded
Context:
Decision:
Consequences:
```

## 2026-12-11 — Consistent layouts across all web pages

**Status** — Proposed

The 71 page routes share the same AIGS brand and controls. Each route uses a layout suited to its job. Course previews use the same visual pattern as their corresponding course or lesson.

| Pages | Shared layout | Content order |
| --- | --- | --- |
| Public and enrollment · 8 | Public layout and section headers | Page or course title, primary action, supporting content. Use a card grid for the catalog and a readable column for help and contact. |
| Authentication · 6 | Centered form | Title, brief instructions, labeled fields, submit action, recovery or sign-in link. The mobile app handoff uses the same visual hierarchy. |
| Learning player · 2 | Course player | Outline on the left, lesson or quiz in the center, available study tools on the right at 1024 px and wider. Below 1024 px, the header opens the side panels. Progress and next-step actions stay with the main content. |
| Student portal · 14 | Dashboard shell | Put the next learning action first on the dashboard. Use the same page header, list, detail, and form patterns for courses, orders, certificates, assignments, announcements, and support. |
| Instructor portal · 10 | Dashboard shell | Put teaching tasks first. Use the same page header and table patterns for courses, students, questions, and grading. Use the detail pattern for student records and course editing. |
| Admin portal · 31 | Dashboard shell | Put operational priorities first. Use the existing Orders and Students patterns for lists, records, and forms. |

### Shared rules

- **Color and typography.** Use the semantic colors in `app/globals.css`. AIGS red marks the primary action and active navigation. Status combines a text label with color or an icon. Use the display face for public and course titles, with the existing UI face for portal titles, controls, and body text. Use one visible H1. Start portal titles at 24 px, public and learning titles at 30–36 px, and lesson reading at 16–18 px.
- **Spacing and width.** Use 16 px gutters on phones, 24 px on tablets, and 32 px in desktop portals. Keep 24 px between major portal sections. Constrain single-column forms to roughly 640–768 px and lesson prose to about 72 characters. Give media and tables the width their content needs.
- **Page actions.** Place one primary page action next to the title or immediately below it on a narrow screen. Put form submission at the end of the form and student progression below lesson content. Give secondary actions outline or ghost styling. Reserve danger styling for destructive actions.
- **Lists and tables.** Put search and filters between the heading and results. Use readable status labels, consistent row links, and a clear way to reset filters. Keep horizontal scrolling inside dense table containers.
- **Detail pages and forms.** Show a back link, record title, and status near the top. Group fields by task. Use visible labels, field-level errors, and a pending state during submission. Show a confirmation or the saved result after success.
- **Page states.** Use the same layout for loading, empty results, and errors. Provide a next action wherever recovery is possible. Give keyboard users visible focus, make modal focus return to the opener, and test labels and wrapping in English, Thai, and Chinese.

### Implementation sequence

1. Extend the existing `AdminPageHeader` pattern into a shared portal header. Start with Student Dashboard, My Learning, and Support, then adopt it in instructor and admin pages that still use custom headers.
2. Extend the existing Orders table, filter bar, and state components to the remaining portal lists. Align record headers and forms with the same spacing and action hierarchy.
3. Use `PublicLayout` and `SectionHeader` across public pages, and align authentication and certificate verification with the same tokens. Keep the three-column learning workspace as its own layout.
4. Verify the route groups at 375, 768, 1024, and 1440 px. Check the player immediately below and at 1024 px, and test keyboard navigation, translated labels, empty results, and form errors on each shared pattern.

## 2026-12-10 — Establish UI/UX agent workflow docs

Status: Accepted (process only)

Context: Extend Cursor agent team with UX researcher, UI designer, and design reviewer without changing application pages.

Decision: Document the living system under `docs/design/`; keep Figma alignment in `docs/design-system-figma.md`; application source unchanged in this change set.

Consequences: Design work writes specs under `docs/design/` first; developer implements only after human design approval.

## 2026-12-10 — Admin UX audit fixes (ops surfaces)

Status: Accepted (implemented in app)

Context: Full-admin UX audit prioritized work-queue alignment, shorter extend paths, cross-links, locale-safe Links, Exam Results stub clarity, empty/clear filters, and reports auth.

Decision: Ship the highest-impact fixes without inventing unapproved product (no full reports redesign, no global search).

Consequences: Dashboard/StatCard, support `needs_attention`, order/ticket/enrollment → student record links, Exam Results “Soon” badge, filter empty states, and `requireAdmin` on reports are live. Full Admin message catalogs and role-label polish remain open.

## 2026-12-10 — Admin Orders design-system pilot

Status: Accepted (spec ready; implementation follows)

Context: Orders-only pilot to introduce admin token aliases and structural shells under `components/admin/*` without a new palette or Students changes. Spec: [`specs/2026-12-10-admin-orders-pilot.md`](./specs/2026-12-10-admin-orders-pilot.md).

Decision:

1. Restore Source/Noto on `.portal-shell` (override Helvetica from `.public-site` for staff portal only).
2. Leave reception dead-end links on order detail as-is.
3. This plan approval is enough to proceed after the spec exists (no second design gate).
4. Include `AdminErrorState` so list query failure is distinct from empty.
5. Add en/th/zh message keys for new chrome strings under `AdminOrders` (keys documented in the spec; developer updates catalogs).

Consequences: Developer may implement `--admin-*` aliases, `components/admin/*` shells, Orders list/detail/new restyle, `orders/loading.tsx`, document-link a11y fix, and message catalogs. Students remain untouched; reuse is documented only. Public marketing Helvetica stays.

## 2026-12-10 — Students admin shell adoption

Status: Accepted (implemented in app)

Context: Follow-up to the Orders pilot. Reuse `components/admin/*` shells on Students list and record header without pagination or domain-panel changes. Spec reuse map: [`specs/2026-12-10-admin-orders-pilot.md`](./specs/2026-12-10-admin-orders-pilot.md) § Students reuse map.

Decision:

1. Students list uses `AdminPageHeader`, `AdminFilterBar`, `AdminDataTable`, `AdminEmptyState`, `AdminErrorState`; skip `AdminPagination`.
2. Student record uses `AdminPageHeader` for back + title + description; tabs/panels/actions stay in `components/students/*`.
3. `listStudentsForStaff` returns `{ rows, error? }` so list query failure can render `AdminErrorState` (mirror Orders).
4. Add `AdminStudents` en/th/zh chrome keys.

Consequences: `/admin/students` list/detail/loading share Orders chrome tokens; no Students pagination product feature; instructor students routes unchanged.

## 2026-12-10 — Course Builder switch guard (sprint 1)

Status: Accepted (implemented in app)

Context: Selecting another curriculum item called `setSelected` before the unsaved-change guard, so dirty editors were torn down and work was lost. Plan approval is enough for this sprint (no separate design gate); no layout redesign.

Decision:

1. Never change `selected` until leave is allowed (`requestSelect` → confirm dialog or clean commit).
2. Shared `EditorFlushHandle` (`flush` / `discardLocal`) registered by content editors and course settings.
3. Switch dialog: Stay | Discard | Save and switch. Discard clears lesson sessionStorage drafts via `discardLocal`.

Consequences: Safe item switching only; sticky header / checklist / question bank remain out of scope for sprint 1.

## 2026-12-10 — Course Builder author workflow (sprint 2)

Status: Accepted (implemented in app)

Context: Authors needed publish readiness beside curriculum rows, clearer breadcrumb focus, more writing room in lessons, and a Questions-first quiz editor. Sprint 1 switch-guard stays; Question Bank stays out of scope.

Decision:

1. Load `PublishIssue[]` in the builder and show per-item error/warning badges on lesson/quiz rows (tooltip = first message).
2. Sticky header breadcrumb: Courses → course title → selection label; Preview copy stresses last-saved content.
3. Lesson editor: clarify Preview shows last saved (warn when dirty); taller Content RichTextEditor; keep sticky sub-bar and Settings sheet.
4. Quiz editor defaults to Questions with sticky points/count/missing-answers summary and lg+ list+editor columns; Settings and Preview are separate views.
5. Widen item-focus main column to `max-w-6xl`.

Consequences: Author workflow polish only; no Question Bank; flush/switch-guard APIs unchanged.

## 2026-12-10 — Course overview layout pattern

Status: Accepted (implemented in app)

Context: Public course detail (`/courses/[courseId]` via `course-detail-page.tsx`) needs a reusable first-decision-surface pattern: learning outcomes, level, study time, curriculum teaser near the title, and a primary “Try a free lesson” CTA that deep-links the first public preview lesson when the user lacks access. Spec exemplar uses dummy “Beginner’s Guide to Ruby” content.

Decision:

1. Extend the existing brand hero as the decision surface; omit missing meta gracefully.
2. When previews exist and the user lacks content access, primary CTA = “Try a free lesson” → first preview lesson URL; enroll/price secondary. Do not use `#curriculum` as that primary target.
3. **On-hero CTA recipe (existing tokens only):** primary = `bg-white text-brand-700`; secondary = transparent/ghost with white border + white text. Aside Card keeps normal Button primary/outline. Hero focus = white/offset ring. No nested `a > button`.
4. **Fold budget:** ≤3 outcomes in hero (+ “See all outcomes” if more); curriculum teaser collapsed behind “Inside the course”; CTA group immediately after meta + outcomes.
5. Schema option A: `courses.level`, `learning_outcomes`, `study_time_minutes` (migration `20261210120000_course_overview_meta.sql`). Option B: sum lesson `estimated_duration_minutes` when course study time is unset. Option C: parse outcomes from description heading until column is filled.
6. Minimal authoring fields on course details form; `CourseOverview` en/th/zh keys; lesson-only hero meta counts.

Spec: [`specs/2026-12-10-course-overview-pattern.md`](./specs/2026-12-10-course-overview-pattern.md) · Prototype note: [`prototypes/2026-12-10-course-overview-ruby.md`](./prototypes/2026-12-10-course-overview-ruby.md)

Consequences: Public course pages use the overview pattern; apply the migration before relying on new columns in hosted environments.

## Open proposals (not implemented)

Status: Proposed

1. Human-readable role labels in sidebar instead of raw slugs (`reception`, `registrar`).
2. Narrow RLS for reception/registrar (security; tracked outside pure visual design).
3. Broader Admin nav `labelKey` coverage after Orders/Students shell adoption.

Do not treat open proposals as shipped product behavior.
