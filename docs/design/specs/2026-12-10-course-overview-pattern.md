# Course overview layout pattern

**Status:** Accepted (implemented)  
**Surface:** `/courses/[courseId]` (and visitor review via `/courses/[courseId]/preview`)  
**Primary file:** `components/courses/course-detail-page.tsx`  
**Exemplar (dummy):** Beginner’s Guide to Ruby — may not exist in DB; use for design/dev/review only  
**Out of scope:** Builder UX, player UI, Stripe/fulfillment logic changes, new brand hex, schema migration in this design pass

Related: [`../design-system.md`](../design-system.md) · [`../design-tokens.json`](../design-tokens.json) · [`../component-library.md`](../component-library.md) · [`../design-decisions.md`](../design-decisions.md) · [`../prototypes/2026-12-10-course-overview-ruby.md`](../prototypes/2026-12-10-course-overview-ruby.md)

---

## Design goal

Define a reusable **course overview** pattern so every public course page presents, near the title (first decision surface):

1. **Learning outcomes** (scannable list; **max 3 in hero**)
2. **Level** (e.g. Beginner)
3. **Study time** (e.g. ~6 hours)
4. **Curriculum teaser** (compact outline **or** collapsed summary + jump to full curriculum)
5. **Primary CTA** that prefers **“Try a free lesson”** (deep-link to the first public preview lesson) when the user lacks content access and at least one preview exists — not merely `#curriculum`
6. **Secondary** enroll / price when preview is the primary action

Preserve existing enrolled / staff / visitor-banner / checkout messaging rules. Missing meta must omit gracefully. Schema today has **no** `courses.level`, `learning_outcomes`, or `study_time` columns — this spec shows the visual pattern with Ruby dummy data and documents interim data options.

---

## Constraints reused

### Tokens

- Brand hero: existing red band (`bg-brand-600`, left rail `border-brand-800`) — no new hex.
- Surfaces: `--surface`, `--surface-muted`, `--border`, `--border-strong`, `--text-primary`, `--text-secondary`.
- Typography: `font-display` for `h1`; `font-sans` for body/meta; white / `text-white/90` on hero.
- Controls: `rounded-sm`; Button variants from `components/ui/button.tsx` **on light surfaces only**.
- Focus on light surfaces: existing `outline` on links/buttons/`summary` from `app/globals.css`.
- Focus **on hero band:** white / near-white ring with offset (see Accessibility) — brand-colored focus is invisible on `bg-brand-600`.

### Components (map, do not reinvent)

| Piece | Reuse |
| --- | --- |
| Page shell | Current `max-w-7xl` public course layout in `course-detail-page.tsx` |
| Hero band | Existing brand section (extend; do not replace with cards) |
| Badge | `components/ui/badge.tsx` — status / enrolled / staff |
| Button | `components/ui/button.tsx` — **aside / light surfaces:** primary / outline as today |
| On-hero CTAs | **Recipe below** (token classes on `Link` or single control) — **not** default `Button` primary/outline |
| Card (enrollment aside) | `components/ui/card.tsx` |
| Price | `CoursePrice`, `BuyCourseButton`, `SelfEnrollButton` |
| Curriculum list | Existing `<details>` modules + Free preview / Open / Locked rows |
| Side nav | `CourseContentsNav` — add Outcomes jump if outcomes render |
| Icons | lucide: `BookOpen`, `Clock`, `Eye`, `CheckCircle`, `Lock`, `ChevronDown`, optional `GraduationCap` / `ListChecks` for level/outcomes |
| Rich description | `RichContent` for About section (unchanged role) |
| Preview data | `getPublicPreviewIds` + lesson links `/courses/[courseId]/lessons/[lessonId]` |

### Routes / auth (unchanged)

| Concern | Rule |
| --- | --- |
| Route | `app/[locale]/courses/[courseId]/page.tsx` → `CourseDetailPage` |
| Visitor review | `audience="visitor"` + amber banner |
| Content access | `isEnrolled` \|\| `canAccessCourse` \|\| staff preview (`?preview=1` + `canManage`) |
| Staff CTA | “Open as staff” / builder when applicable |
| Public previews | `course_lesson_previews` via `getPublicPreviewIds` |
| Locale links | Prefer `@/i18n/navigation` when touching Links (existing page still mixes `next/link`; do not regress locale) |

### Schema GAP (document only — no migration in this design task)

| Desired field | Today | Interim options |
| --- | --- | --- |
| Level | No `courses.level` | **(A)** Add column later (enum/text). Until then omit, or hardcode only in fixtures/specs. |
| Learning outcomes | No `learning_outcomes` | **(A)** `text[]` / JSON later; **(C)** parse structured list from description (e.g. marked list under a known heading) until fields exist. |
| Study time | No `study_time` | **(A)** course-level field later; **(B)** derive from sum of `lessons.estimated_duration_minutes` when present (round to hours; show “~N hours”); omit if all null/zero. |

**Implementation guidance for missing meta:** if a value is null/empty after interim resolution, **do not render** that chip or the outcomes block. Never show “Level: —” or empty bullets.

---

## Dummy fixture — Beginner’s Guide to Ruby

Use for wireframes, prototypes, and visual review when the course is absent from DB:

| Field | Dummy value |
| --- | --- |
| Title | Beginner’s Guide to Ruby |
| Level | Beginner |
| Study time | ~6 hours |
| Outcomes (hero shows all 3) | Identify common ruby treatments; Describe basic gemological tests; Recognize quality factors affecting value |
| Meta counts (hero) | **Lesson-only until full curriculum lists quizzes:** `3 sections · 8 lessons` (omit quiz count in hero meta/teaser chrome) |
| Curriculum teaser | Max 3 section rows (or collapsed “Inside the course” summary) |
| First free preview | “What is a ruby?” → deep-link `/courses/{id}/lessons/{firstPreviewLessonId}` |
| Excerpt (optional) | Short one-liner about gemology basics for newcomers |
| Price (example) | e.g. paid enroll — secondary CTA |

---

## First-viewport fold budget (explicit)

Hero content that competes for the first decision surface must stay inside this budget. **Desktop first viewport** is the reference; mobile stacks the same blocks but may scroll sooner.

| Block | Budget |
| --- | --- |
| Eyebrow / badges | Keep |
| Title (`h1`) | One only |
| Excerpt | Optional; one short paragraph max |
| Meta row | Level · Study time · **lesson-oriented** counts (sections · lessons). Omit quiz count until full `#curriculum` UI surfaces quizzes |
| Learning outcomes | **Max 3 bullets in hero.** If more exist: show 3 + text link “See all outcomes” → `#outcomes` (or full list below hero). Never dump a long list into the fold |
| CTA group | **Immediately after meta + outcomes** — before any expanded curriculum teaser |
| Curriculum teaser | **Either** (A) max **3** section rows + optional free-preview callout, **or** (B) collapsed behind a single “Inside the course” summary/`<details>` with “View full curriculum” → `#curriculum`. Do not expand a long teaser above the CTA group |

**Order inside the brand hero (top → bottom):**

1. Eyebrow / status badges (AIGS · Online learning; draft/enrolled/staff)
2. **Title** (`h1`)
3. Optional excerpt (one short paragraph)
4. **Meta row:** Level · Study time · sections/lessons count (omit missing; lesson-only counts)
5. **Learning outcomes** (`h2` + ≤3 bullets; “See all outcomes” if truncated)
6. **CTA group** (on-hero recipe — see below)
7. **Curriculum teaser** (≤3 rows **or** collapsed summary) + “View full curriculum” → `#curriculum`; highlight first free preview title as a lesson deep-link when space allows under the collapsed/short teaser

Below hero: existing grid — contents nav | About + full curriculum | enrollment aside (sticky on `xl`).

---

## On-hero CTA recipe (critical)

Default `Button` **primary** (`bg-brand-600 text-white`) and **outline** (dark ink / `border-strong`) fail contrast and hierarchy on `bg-brand-600`. Spec a **surface-specific recipe** using **existing tokens only** (no new hex).

### Hero band (`bg-brand-600`)

| Role | Visual recipe (Tailwind / tokens) | Notes |
| --- | --- | --- |
| **Primary** | `bg-white text-brand-700` (or `text-[var(--brand-primary)]`) · hover `bg-white/95` or slight opacity · `rounded-sm` · bold | Near-white fill, brand text. Do **not** use `variant="primary"` |
| **Secondary** | Transparent / ghost: `bg-transparent border border-white text-white` · hover `bg-white/10` · `rounded-sm` · bold | White border + white text. Do **not** use default `variant="outline"` (dark ink) |
| **Focus (both)** | White / near-white focus ring with offset on the brand band, e.g. `focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white` (override brand-colored global focus for these controls only) | Required for visibility on red |

Shared control chrome: reuse Button **size** rhythm (`h-11` / `h-12`, `px-4` / `px-6`, `font-bold`, `rounded-sm`) via class composition — not a new component library.

### Aside Card (light surface)

Keep normal **`Button` primary / outline** (and existing buy/self-enroll controls). Mirror CTA **priority** with hero; do **not** apply the on-hero white/ghost recipe on the light aside.

### Semantics (no nested interactives)

- Prefer **`Link` styled with the recipe classes** for navigational CTAs (try free lesson, enroll sign-in routes, start learning).
- For true `<button>` actions (self-enroll submit), use a single control — if wrapping with Link is needed later, use **Button asChild** (or equivalent) so there is **never** `<a><button>` / nested interactives.
- Hero and aside must not nest `a > button`.

---

## Information architecture (first decision surface)

**Hero = decision surface.** Above the fold (desktop), the learner should answer: *Is this the right course?* and *Can I try before I buy?*

Fold budget and order are defined in **First-viewport fold budget** above.

---

## Wireframe (ASCII)

### Desktop (`xl+`) — visitor, no access, has free preview

```text
┌─ max-w-7xl ─────────────────────────────────────────────────────────────┐
│ ← All courses                                                           │
│ ┌─ HERO (bg-brand-600, border-l-4 brand-800) ─────────────────────────┐ │
│ │ AIGS · Online learning                                              │ │
│ │ Beginner’s Guide to Ruby                          [h1 font-display] │ │
│ │ Short excerpt…                                                      │ │
│ │ ─────────────────────────────────────────────────────────────────── │ │
│ │ [Beginner]  [~6 hours]  [3 sections · 8 lessons]   ← lesson-only    │ │
│ │                                                                     │ │
│ │ What you’ll learn                                   [h2]            │ │
│ │  • Identify common ruby treatments                                  │ │
│ │  • Describe basic gemological tests                                 │ │
│ │  • Recognize quality factors affecting value                        │ │
│ │  (If >3 outcomes: show 3 + “See all outcomes” → #outcomes)          │ │
│ │                                                                     │ │
│ │ [ Try a free lesson ]  PRIMARY on-hero: bg-white text-brand-700     │ │
│ │ [ Enroll Now · $…  ]   SECONDARY on-hero: ghost white border/text   │ │
│ │                                                                     │ │
│ │ Inside the course  (≤3 rows OR collapsed <details>)                 │ │
│ │  01 Foundations          3 lessons                                  │ │
│ │  02 Testing basics       3 lessons                                  │ │
│ │  03 Value factors        2 lessons                                  │ │
│ │  Free preview: What is a ruby? →  (lesson deep-link)                │ │
│ │  View full curriculum ↓                                             │ │
│ └─────────────────────────────────────────────────────────────────────┘ │
│                                                                         │
│ ┌ Contents ┐  ┌─ main ─────────────────────┐  ┌─ aside #enrollment ──┐ │
│ │ Overview │  │ About this course          │  │ thumb · price        │ │
│ │ Outcomes │  │ (RichContent)              │  │ modules / lessons    │ │
│ │ Curric.  │  │ Explore the curriculum     │  │ PRIMARY: Try free…   │ │
│ │  01…     │  │ <details> sections…        │  │   (Button primary)   │ │
│ │ Enroll   │  │ Free preview → / Open / 🔒 │  │ SECONDARY: Enroll    │ │
│ └──────────┘  └────────────────────────────┘  │   (Button outline)   │ │
└─────────────────────────────────────────────────────────────────────────┘
```

### Desktop — enrolled / staff (has content access)

```text
Hero meta + outcomes + CTA + teaser still show when data exists (fold budget applies).
CTA group (on-hero recipe):
  PRIMARY: Start learning / Continue / Open as staff  → resume or first lesson
  No “Try a free lesson” (access already granted).
Aside mirrors the same primary learn CTA with normal Button primary/outline; price may still show as context.
```

### Mobile (`< lg`)

```text
Breadcrumb
Hero (meta → outcomes ≤3 → CTA stack → short/collapsed teaser — full width)
Aside (order-2 today) — enrollment card directly under hero (normal Button variants)
Main — About + curriculum
Contents nav — collapsible (existing CourseContentsNav pattern)
```

Keep current order logic unless implementation prefers CTA aside closer to hero CTAs; **do not hide** hero CTAs on mobile — they are the first decision surface.

---

## CTA priority rules

Compute once; use in **hero CTA group** and **enrollment aside** (aside may keep fuller price/detail; hero stays short). Visual variants differ by surface (on-hero recipe vs Button primary/outline).

| Condition | Primary | Secondary |
| --- | --- | --- |
| No content access **and** `previewLessonIds.size > 0` | **Try a free lesson** → first preview lesson URL (stable order: first ID from `getPublicPreviewIds` / syllabus order preference documented below) | Enroll / Self-enroll / Sign in to enroll / price affordance |
| No content access **and** no previews | Existing enroll / sign-in / “not open” primary | Optional jump to `#curriculum` only if curriculum exists |
| `canSelfEnroll` | Self-enroll primary (or keep free-preview primary if previews exist — **prefer preview first** so “try before enroll” wins) | Self-enroll as secondary when preview is primary |
| Has content access + learn href | Start learning / Continue / Open as staff | Builder outline when `canManage` and no lesson href |
| Visitor review banner | Same CTA rules with anonymous permissions; append `?audience=visitor` on lesson links as today |

**Deep-link definition:**  
`href = /courses/{courseId}/lessons/{firstPreviewLessonId}` (+ visitor query when needed).  
**Do not** use `#curriculum` as the primary “Try a free lesson” target. Curriculum jump remains a separate text link (“View full curriculum”).

**First preview selection:** Prefer the earliest preview lesson in syllabus order (scan modules/lessons; first whose id ∈ `previewLessonIds`). Fallback: first id returned by `getPublicPreviewIds`.

**Aside today:** “Try a free lesson first” → `#curriculum`. Spec **changes** that control to the lesson deep-link when it is primary (or when shown as secondary under enroll-primary with no access + previews).

---

## Component / layout mapping

| UI block | Spec behavior | Likely home |
| --- | --- | --- |
| Hero meta chips | Level, study time, **lesson-only** counts; omit empty | Extend hero in `course-detail-page.tsx` |
| Outcomes list | `h2` + `<ul>` max **3**; “See all outcomes” link if more | New small presentational block or inline in page |
| CTA group | **After** meta + outcomes; on-hero recipe; Link-as-button / no nested a>button | Same handlers/priority as aside |
| Curriculum teaser | ≤3 rows **or** collapsed “Inside the course”; after CTAs; `#curriculum` jump | Inline in hero; full list stays `#curriculum` |
| Enrollment aside | Mirror CTA priority; **normal** Button primary/outline; price, access period, stats | Existing aside |
| Contents nav | Optional `#outcomes` anchor when outcomes render | `course-contents-nav.tsx` |
| Banners | Visitor / preview / checkout — unchanged placement above hero | Existing |

No new CSS framework. Prefer semantic tokens over raw slate where touching styles; existing slate utilities on this page may remain for consistency until a broader public restyle.

---

## States

| State | Treatment |
| --- | --- |
| Loading | Existing route/`loading` if any; no new skeleton required for this pattern unless developer adds page-level loading later |
| Empty curriculum | Omit teaser list; keep “Curriculum modules are being scheduled” in `#curriculum`; omit preview CTA |
| Missing level / outcomes / study time | Omit those UI pieces only |
| No previews | No “Try a free lesson”; enroll/sign-in primary |
| Locked lessons | Existing Lock label; preview rows keep “Free preview →” |
| Linear progression (enrolled) | Existing locked-step behavior unchanged |
| Error (checkout fulfill) | Existing amber/success banners |
| Success (enrolled after checkout) | Existing success banner + enrolled CTAs |
| Draft course (staff) | Status badge + preview mode banner when `?preview=1` |
| Visitor review | Amber status banner; anonymous data |
| Outcomes > 3 | Hero shows 3 + “See all outcomes”; full list at `#outcomes` |
| Long curriculum | Collapsed teaser (option B) or max 3 rows (option A); never push CTAs below a long list |

---

## Responsive notes

| Breakpoint | Behavior |
| --- | --- |
| `< sm` | Hero padding `p-6`; CTAs full-width stacked; outcomes text `text-sm`–`base` |
| `sm+` | Hero `sm:p-10`; title `sm:text-4xl` |
| `< lg` | Single column; aside under hero (current `order-2`); contents nav collapsible; prefer collapsed teaser if cramped |
| `lg` | Two-column: nav + main; aside in flow under main or as today (`lg:col-start-2`) |
| `xl` | Three-column + sticky aside (`xl:sticky xl:top-28`) |

Curriculum teaser: **hard cap 3 rows** or collapsed summary on all breakpoints; always keep preview link (when present) + “View full curriculum”. CTAs remain above expanded teaser content.

---

## i18n keys (en / th / zh)

New chrome under a dedicated namespace (suggested: `CourseOverview`). Developer adds identical keys to `messages/en.json`, `messages/th.json`, `messages/zh.json`. English default copy:

| Key | en default |
| --- | --- |
| `CourseOverview.whatYouWillLearn` | What you’ll learn |
| `CourseOverview.seeAllOutcomes` | See all outcomes |
| `CourseOverview.level` | Level |
| `CourseOverview.studyTime` | Study time |
| `CourseOverview.studyTimeHours` | ~{hours} hours |
| `CourseOverview.studyTimeMinutes` | ~{minutes} minutes |
| `CourseOverview.insideTheCourse` | Inside the course |
| `CourseOverview.viewFullCurriculum` | View full curriculum |
| `CourseOverview.freePreviewLesson` | Free preview: {title} |
| `CourseOverview.tryFreeLesson` | Try a free lesson |
| `CourseOverview.sectionsLessons` | {sections} sections · {lessons} lessons |
| `CourseOverview.eyebrow` | AIGS · Online learning |

**Deferred until quizzes appear in full curriculum UI:** `CourseOverview.sectionsLessonsQuizzes` (`{sections} sections · {lessons} lessons · {quizzes} quizzes`) — do not use in hero meta/teaser while the detail page module list remains lesson-centric.

**Also migrate hard-coded strings on this page into catalogs when implementing** (same three locales), at least:

| Suggested key | Current hard-coded (en) |
| --- | --- |
| `CourseOverview.backToCourses` | ← All courses |
| `CourseOverview.about` | About this course |
| `CourseOverview.exploreCurriculum` | Explore the curriculum |
| `CourseOverview.startJourney` | Start your learning journey |
| `CourseOverview.yourCourse` | Your course |
| `CourseOverview.enrollNow` | Enroll Now |
| `CourseOverview.signInToEnroll` | Sign in to enroll |
| `CourseOverview.signInToStart` | Sign in to start learning |
| `CourseOverview.startLearning` | Start learning |
| `CourseOverview.openAsStaff` | Open as staff |
| `CourseOverview.freePreviewArrow` | Free preview → |
| `CourseOverview.activeEnrollment` | Active Enrollment |
| `CourseOverview.staffAccess` | Staff access |

Thai and Chinese: translator/developer fills; keys must exist in all three files together.

---

## Accessibility

### Heading outline

| Level | Use |
| --- | --- |
| `h1` | Course title only (one per page) |
| `h2` | “What you’ll learn” (outcomes) |
| Teaser label | **Not** a competing `h2`. Use `<p><strong>Inside the course</strong></p>` or `h3` **under** the outcomes `h2` if a heading is required for structure |
| About / Explore curriculum | Keep existing section headings below hero as today |

### CTAs

- Hero/aside navigational CTAs: **`Link` styled as button** (recipe or Button classes) **or** Button asChild — **no nested `a > button`**.
- Visible focus; min tap ~36–44px (`min-h-9` / `size="lg"` rhythm).
- **Hero focus:** white / near-white outline with offset on brand band (see On-hero CTA recipe). Aside keeps default brand focus ring.

### Other

- Curriculum teaser preview link must have discernible name (include lesson title).
- Status badges: text + variant, not color alone.
- Preserve `scroll-mt-*` on `#overview`, `#curriculum`, `#enrollment`, add `#outcomes`.

---

## Acceptance criteria

1. Spec exemplar “Beginner’s Guide to Ruby” documents level, ~6 hours, three outcomes, lesson-only meta counts, ≤3-row/collapsed teaser, and first preview “What is a ruby?”.
2. When public preview exists and user lacks access, **primary** control label is “Try a free lesson” (i18n) and **navigates to the first preview lesson**, not only `#curriculum`.
3. When preview is primary, enroll/price appears as **secondary**.
4. **On-hero CTAs** use white/brand-text primary + white-border ghost secondary; **aside** keeps Button primary/outline. No default brand-fill primary or dark-ink outline on the red hero.
5. **Fold budget:** ≤3 outcomes in hero (+ “See all outcomes” if more); teaser ≤3 rows or collapsed; CTA group immediately after meta + outcomes (before expanded teaser).
6. Enrolled / staff / self-enroll / sign-in / checkout / visitor banners keep current authorization semantics.
7. Missing level, outcomes, or study time → those blocks/chips omitted (no empty placeholders).
8. Full curriculum section remains; hero teaser links to `#curriculum` and preview lesson.
9. Heading outline: one `h1`; outcomes `h2`; teaser label is `p`/`strong` or `h3`, not a second hero `h2`.
10. Hero meta/teaser counts are **lesson-only** until full curriculum UI lists quizzes (Q5 resolved).
11. New chrome strings listed above land in en/th/zh together at implementation time.
12. No new brand colors; reuse tokens/components above.
13. Schema interim options A/B/C documented; implementation may ship UI with omit + B/C without waiting for A.
14. Application code unchanged until human design approval + developer task.

---

## Open data questions

1. **Preferred long-term schema for outcomes?** `text[]` vs JSON with locale variants vs TipTap — product decision before migration (A).
2. **Level vocabulary?** Free text vs enum (`beginner` / `intermediate` / `advanced`) for badges and filters.
3. **Study time derivation (B):** Include quizzes? Cap display? Round up from minutes (`ceil(sum/60)`)?
4. **Parse outcomes from description (C):** Agree on authoring convention (e.g. H2 “What you’ll learn” + `<ul>`) so parsing is deterministic.
5. ~~**Quiz rows in full curriculum UI**~~ **Resolved:** Hero meta and teaser use **lesson-only** counts (`sections · lessons`) until the full `#curriculum` module list surfaces quizzes. Reintroduce quiz counts in teaser/meta only when quiz rows ship in that UI.
6. **Self-enroll + preview:** Confirm product preference: preview-primary with self-enroll secondary (this spec) vs enroll-primary for open courses.

---

## Completion

**Ready for design review** — revised for on-hero CTA contrast, fold budget, and a11y findings; no `app/` or `components/` edits in this change set.
