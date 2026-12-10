# Admin Orders design-system pilot

**Status:** Implementation-ready (plan approved 2026-12-10)  
**Surface:** `/admin/orders`, `/admin/orders/[orderId]`, `/admin/orders/new`  
**Roles:** `admin`, `reception` via `requireOrdersStaff()` — unchanged  
**Out of scope:** Students pages, RLS, payment/enrollment semantics, new deps, new brand hex

Related: [`../design-system.md`](../design-system.md) · [`../design-tokens.json`](../design-tokens.json) · [`../component-library.md`](../component-library.md) · [`../design-decisions.md`](../design-decisions.md)

---

## Design goal

Pilot a reusable **admin chrome layer** on Orders only: alias existing AIGS tokens as `--admin-*`, extract structural shells under `components/admin/*`, and restyle list / detail / new so staff get Source/Noto typography, clearer empty vs error states, and en/th/zh chrome strings — without changing filters, pagination, badges, documents, retry, or authorization.

Students stay untouched; this spec documents a later reuse map only.

---

## Constraints reused

### Tokens

- Brand scale `--aigs-*`, semantic `--brand-primary` / `--surface` / `--border` / `--text-*` from `app/globals.css`.
- Controls: `rounded-sm`; portal main padding `p-4 sm:p-6 lg:p-8`.
- Tailwind `brand-*`, `font-sans` / `font-display`.
- **No new hex.** Pilot adds **aliases only** (`--admin-*` → existing vars). See [`../design-tokens.json`](../design-tokens.json) `adminAliases`.

### Components

| Layer | Reuse |
| --- | --- |
| Primitives | `components/ui/` — Button, Input, Label, Select, Card, Badge, Alert, Skeleton |
| Orders domain | `OrderStatusBadge`, `OrderAccessBadge`, `PaymentChannelBadge`, `OrderDocumentLinks`, `RetryEnrollmentButton`, `RecordOfflineOrderForm` |
| Layout | Existing `DashboardShell` / Sidebar / Header / MobileNav — not rewritten |

### Routes / auth

| Route | Guard |
| --- | --- |
| `/admin/orders` | `requireOrdersStaff()` |
| `/admin/orders/[orderId]` | same; `notFound()` when missing |
| `/admin/orders/new` | same |

Reception allowlist remains `/admin/dashboard` + `/admin/orders*`. Registrar stays blocked from Orders.

### Typography conflict (approved fix)

`DashboardShell` root is `.public-site.portal-shell`. `.public-site` forces Helvetica and reassigns `--font-aigs-sans` / `--font-aigs-display`, which blunts Source Sans 3 / Source Serif 4 / Noto Thai / Noto SC from `app/[locale]/layout.tsx`.

**Decision:** On `.public-site.portal-shell` only, restore app fonts (override Helvetica). Public marketing pages keep Helvetica.

Suggested CSS (developer implements in `globals.css`):

```css
.public-site.portal-shell {
  background-color: var(--admin-surface-muted, var(--background));
  /* Inherit next/font stacks from <html>; undo Helvetica from .public-site */
  --font-aigs-sans: unset;
  --font-aigs-display: unset;
  font-family: var(--font-aigs-sans), ui-sans-serif, system-ui, sans-serif;
  color: var(--admin-ink, var(--text-primary));
}

.public-site.portal-shell h1,
.public-site.portal-shell h2,
.public-site.portal-shell h3 {
  font-family: var(--font-aigs-sans), ui-sans-serif, system-ui, sans-serif;
  letter-spacing: -0.02em;
}
```

Locale font classes on `body` (`Noto_Sans_Thai` / `Noto_Sans_SC`) continue to apply; portal no longer forces Helvetica on the staff tree.

### Other approved decisions

1. Leave **reception dead-end links** on order detail (student / course / enrollment) as-is.
2. This plan approval is enough to implement after this spec exists (no second design gate).
3. Include **`AdminErrorState`** — list query failure distinct from empty.
4. Add **en/th/zh** message keys for new chrome strings (keys listed here; developer updates catalogs).

---

## Token aliases (`--admin-*`)

Define on `:root` (or scoped under `.portal-shell`) as aliases — **map only**:

| Alias | Maps to | Use in pilot |
| --- | --- | --- |
| `--admin-surface` | `var(--surface)` | Cards, filter shell fill |
| `--admin-surface-muted` | `var(--background)` | Page wash, table header tint |
| `--admin-border` | `var(--border)` | Filter border, table rules |
| `--admin-border-strong` | `var(--border-strong)` | Stronger dividers when needed |
| `--admin-ink` | `var(--text-primary)` | Page title, primary cell text |
| `--admin-ink-muted` | `var(--text-secondary)` | Blurbs, labels, secondary cells |
| `--admin-accent` | `var(--brand-primary)` | Primary CTA, active status pill |
| `--admin-accent-hover` | `var(--brand-primary-hover)` | Link / CTA hover |

Prefer `bg-[var(--admin-surface)]`, `text-[var(--admin-ink)]`, etc., on new shells. Existing Tailwind `brand-600` on active pills / links remains acceptable where already used.

---

## Shell components (`components/admin/*`)

Structural only. Not a product DataTable library. Status: **planned / pilot**.

| Shell | File | Responsibility |
| --- | --- | --- |
| `AdminPageHeader` | `components/admin/page-header.tsx` | Title, supporting blurb, optional back link, actions slot |
| `AdminFilterBar` | `components/admin/filter-bar.tsx` | GET form layout wrapper (grid + border + surface) |
| `AdminFilterPills` | `components/admin/filter-pills.tsx` | Status chip row; active uses accent |
| `AdminDataTable` | `components/admin/data-table.tsx` | Card + header title + `overflow-x-auto` + thead chrome |
| `AdminPagination` | `components/admin/pagination.tsx` | Prev/next; preserves query params |
| `AdminEmptyState` | `components/admin/empty-state.tsx` | Empty copy + optional clear-filters / CTA |
| `AdminErrorState` | `components/admin/error-state.tsx` | Query/system failure; distinct from empty |

**Props guidance (implementation sketch):**

- `AdminPageHeader`: `title`, `description?`, `backHref?`, `backLabel?`, `actions?: ReactNode`
- `AdminFilterBar`: `children`, renders as `<form method="get">` or wraps children if caller owns form
- `AdminFilterPills`: `items: { label, href, active }[]` — links via `@/i18n/navigation`
- `AdminDataTable`: `title`, `subtitle?`, `columns` header labels, `children` (tbody rows) **or** compose header + scroll region with caller-supplied `<table>`
- `AdminPagination`: `page`, `totalPages`, `prevHref?`, `nextHref?`
- `AdminEmptyState`: `title`, `description?`, `action?: ReactNode`
- `AdminErrorState`: `title`, `description?`, `action?: ReactNode` — use `role="alert"`; pair with `Alert` variant error when useful

Keep shells presentational; pages own data fetching and href builders.

### Domain components (unchanged behavior)

Stay under `components/orders/*`. Fix nested interactive in `OrderDocumentLinks` (`<a><Button>`) as part of pilot a11y — style the `<a>` as the control or use `Button asChild` / plain link styles; do not nest.

---

## Spec — pages

### List — `/admin/orders`

**Hierarchy**

1. `AdminPageHeader` — title Orders, blurb (payment vs access), primary CTA Record offline payment → `/admin/orders/new`
2. `AdminFilterBar` — Search, Channel, Access, From, To, Apply (preserve hidden `status` when set)
3. `AdminFilterPills` — all / paid / pending / refunded / failed / cancelled
4. `AdminDataTable` — columns: Date, Customer, Item, Amount, Channel, Payment, Access, Documents, Open
5. Row empty → `AdminEmptyState` (filtered: Clear filters; unfiltered: no false “error”)
6. Query failure → `AdminErrorState` (never reuse empty copy)
7. `AdminPagination` when `totalPages > 1`

**ASCII wireframe**

```
┌─────────────────────────────────────────────────────────────┐
│ Orders                              [ Record offline payment ]│
│ Stripe and offline… access separate from payment.            │
├─────────────────────────────────────────────────────────────┤
│ [Search…………] [Channel▾] [Access▾] [From] [To] [Apply]       │
├─────────────────────────────────────────────────────────────┤
│ (all) (paid) (pending) (refunded) (failed) (cancelled)       │
├─────────────────────────────────────────────────────────────┤
│ Orders (N) · Page p of P                                     │
│ Date | Customer | Item | Amt | Ch | Pay | Access | Docs | →  │
│ … rows · hover muted surface · Open link                     │
│ ← Previous                                      Next →       │
└─────────────────────────────────────────────────────────────┘
```

**Behavior preserved:** `hrefFor` / searchParams, `listOrdersForAdmin` filters, badges, document links, `requireOrdersStaff`.

### Detail — `/admin/orders/[orderId]`

**Hierarchy**

1. `AdminPageHeader` — back ← Orders, title Order detail, mono order id as description/meta
2. Grid `lg:grid-cols-2`: Summary card | Customer card
3. Access-missing callout + `RetryEnrollmentButton` (unchanged copy/behavior)
4. Full-width Documents / Stripe or offline panel
5. Cross-links (student / course / enrollment / group) **remain for all orders staff including reception**

**ASCII wireframe**

```
← Orders
Order detail
ord_…
┌──────────────────────┐  ┌──────────────────────┐
│ Summary              │  │ Customer             │
│ Payment · Access     │  │ Name / email         │
│ [Retry if missing]   │  │ Open student record  │
│ Channel · Amount …   │  └──────────────────────┘
└──────────────────────┘
┌────────────────────────────────────────────────┐
│ Stripe & documents  |  Payment details         │
│ Receipt / Invoice · Stripe ids or offline note │
└────────────────────────────────────────────────┘
```

### New — `/admin/orders/new`

**Hierarchy**

1. `AdminPageHeader` — back ← Orders (must use `@/i18n/navigation`), title + blurb
2. Constrained width (`max-w-3xl`): Card (optional) wrapping `RecordOfflineOrderForm`
3. Form behavior, actions, redirects unchanged

**ASCII wireframe**

```
← Orders
Record offline payment
Reception / desk payments…
┌────────────────────────────────────┐
│ RecordOfflineOrderForm             │
│ (existing fields / validation)     │
└────────────────────────────────────┘
```

---

## States

| State | Treatment |
| --- | --- |
| **Loading** | Add `app/[locale]/admin/orders/loading.tsx` — skeleton header + filter strip + table block using `Skeleton`; Retry button keeps existing `isLoading` |
| **Empty (filtered)** | `AdminEmptyState` + Clear filters → `/admin/orders` |
| **Empty (unfiltered)** | `AdminEmptyState` with catalog empty copy; **no** error styling; optional CTA to Record offline |
| **Error (list query)** | `AdminErrorState` + `role="alert"`; actionable retry (reload / soft refresh) distinct from empty |
| **Error (form / retry)** | Existing inline error on form; Retry failure announces via alert pattern already used |
| **Success** | Unchanged — redirect to detail after offline create; `router.refresh()` after retry |
| **Focus** | Visible `focus-visible` outline (`--brand-primary` / `--admin-accent`); pills, Open, Clear, Prev/Next, Retry, document links keyboard reachable; no nested interactives |

Empty vs error rule: **zero rows after a successful query ≠ failed query.** Developer should surface query failures (throw boundary, explicit error return, or `error.tsx` + in-page state) so `AdminErrorState` can render.

---

## Responsive notes

| Viewport | Expectation |
| --- | --- |
| **Desktop (`lg+`)** | Header + CTA on one row; filter grid usable; pills wrap; table readable or scrolls inside wrapper; detail 2-column |
| **Tablet (`md`–`lg`)** | Sidebar visible; filters 2-col; table scrolls horizontally |
| **Mobile (`<md`)** | MobileNav; header stacks (title then CTA); filters single column; Apply full-width end; pills wrap; table must not blow layout; Open / Retry min touch target ~44px; back link first on detail/new |

Breakpoints: Tailwind defaults (`sm` 640, `md` 768, `lg` 1024) per design system.

---

## i18n — `AdminOrders` namespace

Developer adds keys to `messages/en.json`, `messages/th.json`, and `messages/zh.json` together. Spec documents keys and English intent; translations are developer/i18n responsibility.

```json
"AdminOrders": {
  "listTitle": "Orders",
  "listDescription": "Stripe and offline payments. Access is separate from payment — use Retry enrollment when paid but access is missing.",
  "recordOffline": "Record offline payment",
  "searchLabel": "Search",
  "searchPlaceholder": "Email, payment reference, or order id",
  "channelLabel": "Channel",
  "channelAll": "All channels",
  "channelStripe": "Stripe",
  "channelCash": "Cash",
  "channelBankTransfer": "Bank transfer",
  "channelCardPos": "Card (POS)",
  "channelOther": "Other",
  "accessLabel": "Access",
  "accessAll": "All",
  "accessMissing": "Missing (paid)",
  "accessGranted": "Granted (paid)",
  "fromLabel": "From",
  "toLabel": "To",
  "applyFilters": "Apply filters",
  "statusAll": "all",
  "statusPaid": "paid",
  "statusPending": "pending",
  "statusRefunded": "refunded",
  "statusFailed": "failed",
  "statusCancelled": "cancelled",
  "tableTitle": "Orders ({count})",
  "tablePage": "Page {page} of {totalPages}",
  "colDate": "Date",
  "colCustomer": "Customer",
  "colItem": "Item",
  "colAmount": "Amount",
  "colChannel": "Channel",
  "colPayment": "Payment",
  "colAccess": "Access",
  "colDocuments": "Documents",
  "open": "Open",
  "emptyFilteredTitle": "No orders match these filters.",
  "emptyFilteredAction": "Clear filters",
  "emptyTitle": "No orders yet.",
  "emptyDescription": "Record an offline payment or wait for Stripe checkouts to appear here.",
  "emptyAction": "Record offline payment",
  "errorTitle": "Couldn’t load orders.",
  "errorDescription": "Something went wrong loading this list. Try again.",
  "errorRetry": "Try again",
  "prevPage": "Previous",
  "nextPage": "Next",
  "backToOrders": "Orders",
  "detailTitle": "Order detail",
  "summaryTitle": "Summary",
  "customerTitle": "Customer",
  "paymentLabel": "Payment",
  "accessLabelRow": "Access",
  "channelLabelRow": "Channel",
  "amountLabel": "Amount",
  "createdLabel": "Created",
  "paidLabel": "Paid",
  "referenceLabel": "Reference",
  "recordedByLabel": "Recorded by",
  "itemLabel": "Item",
  "accessMissingCallout": "Paid · Enrollment missing. Retry grants access without charging again.",
  "openStudentRecord": "Open student record",
  "openCourseBuilder": "Open course builder",
  "openBundle": "Open bundle",
  "openEnrollment": "Open enrollment",
  "documentsStripeTitle": "Stripe & documents",
  "documentsOfflineTitle": "Payment details",
  "offlineNoStripeNote": "Offline payment — no Stripe checkout session. Access was granted when this order was recorded.",
  "checkoutSessionLabel": "Checkout session",
  "paymentIntentLabel": "Payment intent",
  "invoiceLabel": "Invoice",
  "priceLabel": "Price",
  "stripeCustomerLabel": "Customer",
  "newTitle": "Record offline payment",
  "newDescription": "Reception / desk payments for online courses and bundles. Create a walk-in student here or pick an existing one. Stripe online checkout is unchanged.",
  "loadingLabel": "Loading orders"
}
```

**Pilot scope note:** Prefer wiring chrome (header, filters, empty, error, pagination, detail section titles) in this pass. Deep form field strings inside `RecordOfflineOrderForm` may remain English until a follow-up unless trivial to key.

---

## Students reuse map (no Students change)

> **Accepted follow-up (2026-12-10):** Students list/record header now use the shells below (`AdminStudents` i18n; `listStudentsForStaff` → `{ rows, error? }`). Domain panels unchanged; still no Students pagination.

Do **not** edit `app/[locale]/admin/students/**` or `components/students/**` in this pilot.

| Students today | Later shell |
| --- | --- |
| Title + blurb | `AdminPageHeader` |
| Search form | `AdminFilterBar` |
| Card + table | `AdminDataTable` |
| “No students” + clear | `AdminEmptyState` |
| (no list error UI yet) | `AdminErrorState` when query errors are surfaced |
| No pagination yet | Skip `AdminPagination` until needed |

Domain tabs/panels stay in `components/students/*`.

---

## Accessibility

- Labels: every filter control keeps `Label` + matching `id`.
- Focus: pills, links, buttons, pagination use visible focus; do not remove base `focus-visible` styles.
- No nested interactive elements (document links fix).
- Status: badges keep text + variant (not color alone).
- Error: `AdminErrorState` / Retry failures expose `role="alert"` or `Alert` error.
- Locale: all in-app navigation via `@/i18n/navigation` (fix new page back link currently on `next/link`).

---

## Files expected at implementation (developer)

**Add**

- `components/admin/page-header.tsx`
- `components/admin/filter-bar.tsx`
- `components/admin/filter-pills.tsx`
- `components/admin/data-table.tsx`
- `components/admin/pagination.tsx`
- `components/admin/empty-state.tsx`
- `components/admin/error-state.tsx`
- `app/[locale]/admin/orders/loading.tsx`

**Edit**

- `app/globals.css` — `--admin-*` aliases; `.portal-shell` font restore
- `app/[locale]/admin/orders/page.tsx`
- `app/[locale]/admin/orders/[orderId]/page.tsx`
- `app/[locale]/admin/orders/new/page.tsx`
- `components/orders/order-document-links.tsx` (nested interactive)
- `messages/en.json`, `messages/th.json`, `messages/zh.json` — `AdminOrders` keys
- Design docs already updated with this spec

**Do not touch**

- Students routes/components
- RLS / migrations
- Order query/action semantics (filters, fulfill, retry)
- New npm dependencies
- Unrelated admin domains

---

## Acceptance checklist

- [ ] Desktop: header + CTA visible; filters/pills usable at `lg`; table readable or scrolls; detail 2-col at `lg`
- [ ] Mobile: filters stack; Apply reachable; table contained; Open/Retry tappable; back link first on detail/new
- [ ] Keyboard: labeled filters; pills / Open / Clear / Prev / Next / Retry / docs focusable with visible focus; no nested interactives
- [ ] Loading: `orders/loading.tsx` skeleton shows; Retry keeps `isLoading`
- [ ] Empty filtered: empty copy + Clear filters; not styled as system error
- [ ] Empty unfiltered: distinct empty copy; not `AdminErrorState`
- [ ] Error: list failure uses `AdminErrorState` (≠ empty)
- [ ] Fonts: staff portal uses Source/Noto (not Helvetica); public marketing still Helvetica
- [ ] i18n: `AdminOrders` keys present in en + th + zh; chrome strings use `useTranslations` / `getTranslations`
- [ ] Behavior: same filters, pagination params, badges, documents, retry (no re-charge), `requireOrdersStaff`; registrar still blocked
- [ ] Reception dead-end cross-links still visible on detail
- [ ] Students pages unchanged
- [ ] Checks: `npm run lint`, `npm run build` (plus manual matrix above)

---

## Open questions

None blocking. Approved decisions cover fonts, reception links, implementation gate, error state, and i18n.

Optional follow-ups (out of pilot): human-readable sidebar role labels; full Admin nav `labelKey` coverage; Students adoption of shells.

---

## Completion

**Ready for design review / implementation.**  
Plan approval already authorizes developer work once this spec is in place. No application source was modified by the UI designer.
