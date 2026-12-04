-- Lesson-scoped AI tutor turn log (enrolled / staff only; enforced in app + RLS).

CREATE TABLE public.lesson_tutor_turns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  course_id uuid NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id uuid NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  question text NOT NULL CHECK (char_length(btrim(question)) BETWEEN 1 AND 1000),
  answer text NOT NULL CHECK (char_length(btrim(answer)) >= 1),
  citations jsonb NOT NULL DEFAULT '[]'::jsonb,
  model text NOT NULL,
  token_usage jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX lesson_tutor_turns_user_created
  ON public.lesson_tutor_turns(user_id, created_at DESC);

CREATE INDEX lesson_tutor_turns_course_lesson
  ON public.lesson_tutor_turns(course_id, lesson_id, created_at DESC);

ALTER TABLE public.lesson_tutor_turns ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.lesson_tutor_turns FROM anon;
GRANT SELECT, INSERT ON public.lesson_tutor_turns TO authenticated;

CREATE POLICY lesson_tutor_turns_select ON public.lesson_tutor_turns
FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.is_admin()
  OR public.is_assigned_instructor(course_id)
);

CREATE POLICY lesson_tutor_turns_insert ON public.lesson_tutor_turns
FOR INSERT TO authenticated
WITH CHECK (
  user_id = (SELECT auth.uid())
  AND public.can_access_course_content(course_id)
  AND (
    EXISTS (
      SELECT 1 FROM public.lessons l
      WHERE l.id = lesson_tutor_turns.lesson_id
        AND l.course_id = lesson_tutor_turns.course_id
    )
    OR EXISTS (
      SELECT 1 FROM public.course_steps s
      WHERE s.lesson_id = lesson_tutor_turns.lesson_id
        AND s.course_id = lesson_tutor_turns.course_id
    )
  )
);
