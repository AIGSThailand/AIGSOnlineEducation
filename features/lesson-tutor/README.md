# Lesson tutor

OpenAI-powered, lesson-scoped Q&A for enrolled learners and staff.

## Enable

Server-only env (never `NEXT_PUBLIC_`):

```ini
LESSON_TUTOR_ENABLED=true
OPENAI_API_KEY=sk-...
OPENAI_LESSON_TUTOR_MODEL=gpt-4o-mini
```

The UI stays hidden unless both the flag is `true` and an API key is present.

## Access rules

- Requires signed-in user with `canAccessCourse` (enrollment / assigned instructor / admin)
- Refuses free-preview visitors and linear-locked lessons
- Rate limit: 20 questions per user per hour
- Answers are grounded in the current lesson HTML + transcript only

## Storage

`lesson_tutor_turns` logs each question/answer for audit (RLS: own rows; admins all; assigned instructors for their courses).
