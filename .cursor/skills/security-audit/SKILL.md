---
name: security-audit
description: Audits AIGS LMS authentication, RLS, staff allowlists, Stripe webhooks, and secret handling. Use for a security review of this repository. Read-only and does not print secrets.
disable-model-invocation: true
---

# Security audit

Read-only. Never print env values, keys, or tokens. Name the variable, not the value.

## Check

- `requireAuth` / `requireRole` or the staff helpers in `lib/auth/staff.ts` guard server mutations.
- Reception paths are only `/admin/dashboard` and `/admin/orders`. Registrar paths are dashboard, students, and enrollments.
- RLS matches those helpers. A policy that grants more than the server allowlist is a finding.
- `app/api/stripe/webhook/route.ts` still verifies the Stripe signature before fulfillment.
- Order writes stay on the service role. Students cannot mark an order paid from the client.
- `lib/supabase/admin.ts` is not imported by a Client Component.
- Enrollment cannot be self-granted for a paid course from the browser.
- Logs and errors do not include session tokens or service-role keys.

## Report

```markdown
## Confirmed findings
## Unverified
## Do not change in this audit
```

Do not edit policies during the audit.
