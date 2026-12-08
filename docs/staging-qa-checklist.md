# Staging QA checklist (student cutover)

Run this on the **staging** environment before inviting pilot students. Check each box; note failures with course ID / screenshot.

Related: [deployment.md](./deployment.md) · [environments.md](./environments.md) · [pilot-student-email.md](./pilot-student-email.md) · LearnDash migrator under `features/migration/learndash/`

---

## 0. Preconditions

- [ ] Staging URL known: `{STAGING_URL}`
- [ ] Migrations applied to staging Supabase
- [ ] LearnDash migrate completed on staging (courses → users → progress → groups) and counts reconciled
- [ ] Supabase Auth: Site URL + redirect URLs include staging origin; SMTP works for reset mail
- [ ] Stripe **test** keys + webhook pointed at staging `/api/stripe/webhook`
- [ ] Admin can log in on staging

**Test accounts**

| Role | Email | Notes |
|------|-------|-------|
| Admin | | |
| Migrated student A | | Has enrollment + some progress |
| Migrated student B | | Group / bundle access if used |
| New student (register) | | Fresh account |

---

## 1. Auth

- [ ] Open `{STAGING_URL}/login`
- [ ] Forgot password for migrated student → email arrives → set new password → land in dashboard
- [ ] Sign in with email/password works after reset
- [ ] Sign in with Google (same email) works, or document as out of scope for pilot
- [ ] Register new student → can browse catalog
- [ ] Logged-out user hitting `/student/courses` redirects to login
- [ ] Locale switcher works (`/`, `/th`, `/zh`) without breaking login

---

## 2. My Learning & access

- [ ] Migrated student sees expected courses under **My Learning**
- [ ] Expired enrollments (if any) show as past/expired, not as active
- [ ] Open-access course: signed-in learner can open content / self-enroll as designed
- [ ] Paid course without enroll: blocked until purchase
- [ ] Group/bundle member sees bundled courses (if applicable)

---

## 3. Course player & progress

Pick one migrated course with video + at least one quiz:

- [ ] Open course → curriculum loads
- [ ] Resume / Continue goes to a sensible next step
- [ ] Video plays (or fails loudly with known media issue logged)
- [ ] Mark step complete → progress % updates
- [ ] Linear lock: cannot skip ahead if course is linear
- [ ] Quiz attempt submits and records completion
- [ ] Player **Exit / My Learning** returns to portal
- [ ] Refresh mid-course: progress still correct

---

## 4. Catalog & commerce (Stripe test)

- [ ] Catalog lists published courses; search/filters OK
- [ ] Course detail shows price / enroll CTA correctly
- [ ] Test checkout completes → webhook enrolls → course appears in My Learning
- [ ] Cancelled checkout does **not** enroll
- [ ] Unpaid order callout / Continue payment works if used
- [ ] Bundle checkout (if used) enrolls expected courses

---

## 5. Certificates (policy check)

- [ ] Completing a course that should certify issues or queues a certificate **or**
- [ ] Documented: “legacy LearnDash certs not imported; re-earn / contact support”
- [ ] Public verify page works for a newly issued cert (if issuing on staging)

---

## 6. Support & announcements

- [ ] Student can open Support and create a ticket
- [ ] Admin sees ticket and can reply
- [ ] Active announcement appears on student dashboard / list

---

## 7. Stub routes (must not confuse pilots)

- [ ] **Assignments** / **Grades** hidden from student nav **or** clearly labeled as unavailable
- [ ] Direct URL to stubs does not look like a broken production feature (redirect or friendly message)

---

## 8. Admin smoke (staff)

- [ ] Users list shows migrated students
- [ ] Enrollments match LearnDash sample
- [ ] Course builder open/publish still works
- [ ] Translations page loads (admin only)
- [ ] Email settings present for staging `APP_ENV`

---

## 9. Go / no-go

| Area | Pass? | Blocker notes |
|------|-------|---------------|
| Auth / password reset | | |
| Migrated enrollments | | |
| Player + progress | | |
| Media/video | | |
| Stripe test checkout | | |
| Stubs hidden | | |
| Cert policy agreed | | |

**Go to pilot email** only if Auth, enrollments, player, and stubs are Pass.

**Go to production migrate** only after pilot feedback is green and reconcile is re-run on production.

---

## Quick click path (happy path)

1. Forgot password → login  
2. Dashboard → resume CTA  
3. Complete one lesson step  
4. Back to My Learning  
5. (Optional) Catalog → test purchase → return to course  
6. Open Support → create ticket  

Time budget: ~20–30 minutes per tester.
