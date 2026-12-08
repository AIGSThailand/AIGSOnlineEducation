# Pilot student email (old site → new LMS)

Use this when inviting a small group from LearnDash / `edu.aigsthailand.com` to test the new platform before full cutover.

Replace the placeholders in `{braces}`.

---

## Subject options

- Your AIGS courses are moving — please try the new learning site  
- Action needed: set your password on the new AIGS Online Education site  
- Pilot access: AIGS Online Education (new platform)

---

## Email body (English)

```text
Dear {FirstName},

We are upgrading AIGS Online Education to a new learning platform.

You are invited to a short pilot so we can confirm your courses and progress work correctly before everyone moves.

What to do (about 10 minutes)
1. Open: {PRODUCTION_OR_STAGING_URL}
2. Click Sign in
3. Enter the same email you use on the current AIGS site: {StudentEmail}
4. Click Forgot password? and set a new password
   (Your old password will not work on the new site.)
5. After sign-in, open My Learning and continue a lesson in: {CourseName}

Optional: you can also use Sign in with Google if you use the same email with Google.

Please check
- Your enrolled course(s) appear under My Learning
- Videos and lessons open
- Your progress looks roughly right (completed lessons still marked complete)

If something is missing or wrong, reply to this email with:
- Your full name and course title
- What you expected vs what you saw
- A screenshot if possible

Pilot window: {StartDate} – {EndDate}
Support: {SupportEmail} or reply to this message

Thank you for helping us test the new site.
AIGS Online Education Team
```

---

## Short Thai version (optional)

```text
เรียน คุณ{FirstName}

AIGS กำลังย้ายระบบเรียนออนไลน์ไปแพลตฟอร์มใหม่
ขอเชิญท่านทดลองใช้งานช่วงนำร่อง

ขั้นตอน
1. เปิด {PRODUCTION_OR_STAGING_URL}
2. กด Sign in แล้วใช้อีเมลเดิมของท่าน
3. กด Forgot password? เพื่อตั้งรหัสผ่านใหม่ (รหัสเดิมใช้ไม่ได้)
4. เข้า My Learning และลองเรียนในหลักสูตร {CourseName}

หากพบปัญหา กรุณาตอบกลับอีเมลนี้ พร้อมชื่อหลักสูตรและรายละเอียด

ช่วงนำร่อง: {StartDate} – {EndDate}
ขอบคุณครับ/ค่ะ
ทีม AIGS Online Education
```

---

## Staff notes

- Migrated accounts are email-confirmed with a **random** password — forgot-password is required unless they use Google with the same email.
- Prefer **staging** for internal staff pilots; use **production** only after staging QA passes and migrate/reconcile is done.
- Send to a small list first (5–20 students) across 1–2 active courses.
- Track replies in Support or a shared spreadsheet: email, course, issue, status.
