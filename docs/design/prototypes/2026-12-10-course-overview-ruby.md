# Prototype note — Course overview (Ruby fixture)

**Status:** Design-only · dummy data · revised after design-review Fail  
**Spec:** [`../specs/2026-12-10-course-overview-pattern.md`](../specs/2026-12-10-course-overview-pattern.md)  
**Purpose:** Static content checklist for visual review when “Beginner’s Guide to Ruby” is not in the database.

## Fixture

- **Title:** Beginner’s Guide to Ruby  
- **Level:** Beginner  
- **Study time:** ~6 hours  
- **Outcomes (hero max 3):**
  1. Identify common ruby treatments  
  2. Describe basic gemological tests  
  3. Recognize quality factors affecting value  
- **Meta counts:** `3 sections · 8 lessons` (lesson-only; omit quiz count until full curriculum lists quizzes)  
- **Curriculum teaser:** ≤3 section rows **or** collapsed “Inside the course” summary  
- **First free preview:** What is a ruby? → deep-link lesson URL (not `#curriculum`)  
- **Primary CTA (no access + preview):** Try a free lesson — **on-hero:** `bg-white text-brand-700`  
- **Secondary:** Enroll / price — **on-hero:** transparent + white border + white text  
- **Aside CTAs:** normal Button primary / outline on light Card  

## Fold budget (first viewport)

1. Meta + outcomes (≤3)  
2. **CTA group next** (before long/expanded teaser)  
3. Teaser: ≤3 rows or collapsed behind “Inside the course”  

## Hero sketch (text)

```text
AIGS · Online learning
Beginner’s Guide to Ruby                         ← h1 only
[Beginner]  [~6 hours]  [3 sections · 8 lessons] ← lesson-only counts

What you’ll learn                                ← h2
• Identify common ruby treatments
• Describe basic gemological tests
• Recognize quality factors affecting value
(If >3: + “See all outcomes” → #outcomes)

[ Try a free lesson ]   ← primary: white fill, brand-700 text; Link-as-button
[ Enroll Now ]          ← secondary: ghost white border/text; Link-as-button
                        ← focus: white/offset ring on brand band

Inside the course       ← p/strong or h3 (not competing h2)
01 …  02 …  03 …        ← max 3 rows OR collapsed <details>
Free preview: What is a ruby? →
View full curriculum ↓
```

## Aside sketch (contrast check)

```text
#enrollment Card (light surface)
[ Try a free lesson ]   ← Button primary (bg-brand-600)
[ Enroll Now ]          ← Button outline (dark ink OK here)
```

## Review checklist

- [ ] Outcomes + meta sit near the title; **≤3 outcomes** in hero
- [ ] CTA group sits **immediately after** meta + outcomes (before expanded teaser)
- [ ] Teaser is ≤3 rows **or** collapsed; does not bury CTAs
- [ ] On-hero primary is white/brand text — **not** default Button primary
- [ ] On-hero secondary is white ghost — **not** dark-ink outline
- [ ] Aside keeps normal Button primary/outline
- [ ] No nested `a > button`; Link styled as button (or Button asChild)
- [ ] Hero focus ring is white/offset on brand band
- [ ] One `h1`; outcomes `h2`; teaser label not a second `h2`
- [ ] Meta counts lesson-only (no quiz count until curriculum UI shows quizzes)
- [ ] Missing meta would omit chips (test by mentally dropping Level)
- [ ] Primary preview CTA is a lesson deep-link
- [ ] Enrolled/staff paths do not show Try a free lesson as primary
- [ ] No real PII; no `app/` edits from this prototype
