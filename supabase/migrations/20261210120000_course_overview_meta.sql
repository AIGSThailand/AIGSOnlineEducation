-- Course overview meta: level, learning outcomes, study time (option A).
-- Study time may also be derived from lesson estimated_duration_minutes (option B).

ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS level text,
  ADD COLUMN IF NOT EXISTS learning_outcomes text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS study_time_minutes integer;

COMMENT ON COLUMN public.courses.level IS
  'Optional learner-facing level label (e.g. Beginner); free text for now.';

COMMENT ON COLUMN public.courses.learning_outcomes IS
  'Ordered list of learning outcomes shown on the public course overview.';

COMMENT ON COLUMN public.courses.study_time_minutes IS
  'Optional total study time in minutes; when null, UI may sum lesson estimated_duration_minutes.';

ALTER TABLE public.courses
  DROP CONSTRAINT IF EXISTS courses_study_time_minutes_nonnegative;

ALTER TABLE public.courses
  ADD CONSTRAINT courses_study_time_minutes_nonnegative
  CHECK (study_time_minutes IS NULL OR study_time_minutes >= 0);
