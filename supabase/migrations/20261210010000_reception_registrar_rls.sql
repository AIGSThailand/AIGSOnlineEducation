-- Sprint 3: capability helpers + RLS for reception / registrar (after enum values exist).

CREATE OR REPLACE FUNCTION public.is_reception()
RETURNS BOOLEAN AS $$
  SELECT (public.current_user_role() = 'reception');
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.is_registrar()
RETURNS BOOLEAN AS $$
  SELECT (public.current_user_role() = 'registrar');
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- Desk staff: offline orders + retry enrollment (admin or reception).
CREATE OR REPLACE FUNCTION public.can_manage_orders()
RETURNS BOOLEAN AS $$
  SELECT public.current_user_role() IN ('admin', 'reception');
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- Student records / enrollments staff (admin or registrar).
CREATE OR REPLACE FUNCTION public.can_manage_student_records()
RETURNS BOOLEAN AS $$
  SELECT public.current_user_role() IN ('admin', 'registrar');
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- ------------------------------------------------------------------------------
-- Profiles: reception + registrar can read student profiles for desk / records
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "profiles_select_policy" ON public.profiles;
CREATE POLICY "profiles_select_policy" ON public.profiles
FOR SELECT USING (
  id = auth.uid()
  OR public.can_manage_orders()
  OR public.can_manage_student_records()
  OR (
    public.is_instructor() AND EXISTS (
      SELECT 1 FROM public.enrollments e
      JOIN public.course_instructors ci ON ci.course_id = e.course_id
      WHERE e.student_id = profiles.id
        AND ci.instructor_id = auth.uid()
    )
  )
);

-- ------------------------------------------------------------------------------
-- Orders: staff with order capability can SELECT (writes remain service role)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS orders_select_own_or_admin ON public.orders;
DROP POLICY IF EXISTS orders_select_own_or_staff ON public.orders;
CREATE POLICY orders_select_own_or_staff ON public.orders
FOR SELECT TO authenticated
USING (
  user_id = (SELECT auth.uid())
  OR public.can_manage_orders()
);

-- ------------------------------------------------------------------------------
-- Enrollments: registrar can read all + update (extend access)
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "enrollments_select_policy" ON public.enrollments;
CREATE POLICY "enrollments_select_policy" ON public.enrollments
FOR SELECT USING (
  student_id = auth.uid()
  OR public.can_manage_student_records()
  OR public.is_assigned_instructor(course_id)
);

DROP POLICY IF EXISTS "enrollments_manage_policy" ON public.enrollments;
CREATE POLICY "enrollments_manage_policy" ON public.enrollments
FOR ALL
USING (public.can_manage_student_records())
WITH CHECK (public.can_manage_student_records());

-- ------------------------------------------------------------------------------
-- Progress / quiz / certificates / support: registrar Student Record reads
-- ------------------------------------------------------------------------------
DROP POLICY IF EXISTS "progress_select_policy" ON public.lesson_progress;
CREATE POLICY "progress_select_policy" ON public.lesson_progress
FOR SELECT USING (
  student_id = auth.uid()
  OR public.can_manage_student_records()
  OR public.is_assigned_instructor(course_id)
);

DROP POLICY IF EXISTS "step_progress_select" ON public.step_progress;
CREATE POLICY "step_progress_select" ON public.step_progress
FOR SELECT USING (
  student_id = auth.uid()
  OR public.can_manage_student_records()
  OR public.is_assigned_instructor(course_id)
);

DROP POLICY IF EXISTS "quiz_attempts_select" ON public.quiz_attempts;
CREATE POLICY "quiz_attempts_select" ON public.quiz_attempts
FOR SELECT USING (
  student_id = auth.uid()
  OR public.can_manage_student_records()
  OR public.is_assigned_instructor(course_id)
  OR (
    public.is_group_leader((
      SELECT gc.group_id FROM public.group_courses gc
      WHERE gc.course_id = quiz_attempts.course_id
      LIMIT 1
    ))
  )
);

DROP POLICY IF EXISTS "earned_certificates_select" ON public.earned_certificates;
CREATE POLICY "earned_certificates_select" ON public.earned_certificates
FOR SELECT USING (
  student_id = auth.uid()
  OR public.can_manage_student_records()
  OR (course_id IS NOT NULL AND public.is_assigned_instructor(course_id))
);

DROP POLICY IF EXISTS "support_tickets_select" ON public.support_tickets;
CREATE POLICY "support_tickets_select"
  ON public.support_tickets FOR SELECT
  USING (
    user_id = auth.uid()
    OR public.is_admin()
    OR public.can_manage_student_records()
  );

DROP POLICY IF EXISTS "support_messages_select" ON public.support_messages;
CREATE POLICY "support_messages_select"
  ON public.support_messages FOR SELECT
  USING (
    public.is_admin()
    OR public.can_manage_student_records()
    OR EXISTS (
      SELECT 1 FROM public.support_tickets t
      WHERE t.id = support_messages.ticket_id
        AND t.user_id = auth.uid()
    )
  );

-- Staff who can act on orders/students may write their own audit rows.
DROP POLICY IF EXISTS "admin_audit_insert" ON public.admin_audit_events;
CREATE POLICY "admin_audit_insert" ON public.admin_audit_events
FOR INSERT TO authenticated
WITH CHECK (
  actor_id = auth.uid()
  AND (
    public.is_admin()
    OR public.can_manage_student_records()
    OR public.can_manage_orders()
  )
);
