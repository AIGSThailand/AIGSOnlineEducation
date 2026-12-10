# User personas (verified roles)

Personas are grounded in application roles from `types/database.types.ts` and nav/allowlists in `components/layout/nav-config.ts` and `lib/auth/staff.ts`. They are not fictional market research.

## Admin

- **Goal:** Operate the whole LMS — content, commerce, people, support, settings.
- **Primary surfaces:** `/admin/*` (full nav).
- **Constraints:** Only role that may change roles/settings; must not be confused with desk staff.

## Reception

- **Goal:** Record walk-in / offline payments and recover paid orders missing access.
- **Primary surfaces:** `/admin/dashboard`, `/admin/orders` (+ nested).
- **Constraints:** Must not reach Users, Settings, course builder, or student records via allowlist.

## Registrar

- **Goal:** Resolve student access and progress (Student Record, enrollments, extend access).
- **Primary surfaces:** `/admin/dashboard`, `/admin/students`, `/admin/enrollments`.
- **Constraints:** Must not manage orders desk or platform settings via allowlist.

## Instructor

- **Goal:** Teach assigned courses; see scoped students and curriculum tools.
- **Primary surfaces:** `/instructor/*` (and limited student account links in nav).
- **Constraints:** Course-scoped data via `course_instructors`.

## Student

- **Goal:** Learn, buy/access courses, certificates, support.
- **Primary surfaces:** `/student/*`, public catalog `/courses`.
- **Constraints:** Own data under RLS; locale-aware student nav strings.

## Assumptions (labeled)

- Desk staff may prefer Thai or English at reception — **assumption**; portal currently hardcodes much admin English.
- Formal exam / attendance personas live in AIGS School System unless this LMS owns them — stub Exam Results tab supports that boundary.
