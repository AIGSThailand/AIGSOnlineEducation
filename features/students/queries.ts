import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/permissions";
import { listEnrollmentProgressForStudent } from "@/features/progress/staff-queries";
import type { EnrollmentProgressRow } from "@/features/progress/staff-queries";
import type { UserRole } from "@/types/database.types";

export type StudentListItem = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  displayName: string;
  createdAt: string;
  enrollmentCount: number;
};

export type StudentRecordHeader = {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  displayName: string;
  role: UserRole;
  createdAt: string;
};

export type StudentQuizAttemptRow = {
  id: string;
  quizId: string;
  quizTitle: string;
  courseId: string;
  courseTitle: string;
  attemptNumber: number;
  startedAt: string;
  submittedAt: string | null;
  percentage: number | null;
  pointsEarned: number | null;
  pointsPossible: number | null;
  /** null = in progress or not graded; never treat incomplete course steps as failed */
  passed: boolean | null;
  outcome: "passed" | "not_passed" | "in_progress";
};

async function staffCourseIds(): Promise<string[] | null> {
  const user = await getCurrentUser();
  const role = user?.profile?.role;
  if (role === "admin") return null;
  if (role !== "instructor" || !user) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("course_instructors")
    .select("course_id")
    .eq("instructor_id", user.id)
    .returns<{ course_id: string }[]>();
  if (error) throw new Error(error.message);
  return (data || []).map((row) => row.course_id);
}

function displayName(
  firstName: string | null,
  lastName: string | null,
  email: string
): string {
  const name = `${firstName?.trim() || ""} ${lastName?.trim() || ""}`.trim();
  return name || email || "Student";
}

/** Admin: all students. Instructor: students enrolled in their courses. */
export async function listStudentsForStaff(search?: string): Promise<StudentListItem[]> {
  const allowed = await staffCourseIds();
  if (allowed && allowed.length === 0) return [];

  const supabase = await createClient();
  const q = search?.trim() || "";

  if (allowed) {
    const { data: enrollments, error: enrollError } = await supabase
      .from("enrollments")
      .select("student_id")
      .in("course_id", allowed)
      .returns<{ student_id: string }[]>();
    if (enrollError) throw new Error(enrollError.message);
    const studentIds = Array.from(new Set((enrollments || []).map((e) => e.student_id)));
    if (studentIds.length === 0) return [];

    let profileQuery = supabase
      .from("profiles")
      .select("id, email, first_name, last_name, created_at")
      .in("id", studentIds)
      .order("created_at", { ascending: false })
      .limit(300);

    if (q) {
      const safe = q.replace(/[,()]/g, " ").trim();
      if (safe) {
        profileQuery = profileQuery.or(
          `email.ilike.%${safe}%,first_name.ilike.%${safe}%,last_name.ilike.%${safe}%`
        );
      }
    }

    const { data: profiles, error } = await profileQuery.returns<
      {
        id: string;
        email: string;
        first_name: string | null;
        last_name: string | null;
        created_at: string;
      }[]
    >();
    if (error) throw new Error(error.message);

    const countByStudent = new Map<string, number>();
    for (const row of enrollments || []) {
      if (!studentIds.includes(row.student_id)) continue;
      countByStudent.set(row.student_id, (countByStudent.get(row.student_id) || 0) + 1);
    }

    return (profiles || []).map((p) => ({
      id: p.id,
      email: p.email,
      firstName: p.first_name,
      lastName: p.last_name,
      displayName: displayName(p.first_name, p.last_name, p.email),
      createdAt: p.created_at,
      enrollmentCount: countByStudent.get(p.id) || 0,
    }));
  }

  let query = supabase
    .from("profiles")
    .select("id, email, first_name, last_name, created_at")
    .eq("role", "student")
    .order("created_at", { ascending: false })
    .limit(300);

  if (q) {
    const safe = q.replace(/[,()]/g, " ").trim();
    if (safe) {
      query = query.or(
        `email.ilike.%${safe}%,first_name.ilike.%${safe}%,last_name.ilike.%${safe}%`
      );
    }
  }

  const { data: profiles, error } = await query.returns<
    {
      id: string;
      email: string;
      first_name: string | null;
      last_name: string | null;
      created_at: string;
    }[]
  >();
  if (error) throw new Error(error.message);

  const ids = (profiles || []).map((p) => p.id);
  const countByStudent = new Map<string, number>();
  if (ids.length > 0) {
    const { data: enrollments } = await supabase
      .from("enrollments")
      .select("student_id")
      .in("student_id", ids)
      .returns<{ student_id: string }[]>();
    for (const row of enrollments || []) {
      countByStudent.set(row.student_id, (countByStudent.get(row.student_id) || 0) + 1);
    }
  }

  return (profiles || []).map((p) => ({
    id: p.id,
    email: p.email,
    firstName: p.first_name,
    lastName: p.last_name,
    displayName: displayName(p.first_name, p.last_name, p.email),
    createdAt: p.created_at,
    enrollmentCount: countByStudent.get(p.id) || 0,
  }));
}

export async function getStudentRecordHeader(
  userId: string
): Promise<StudentRecordHeader | null> {
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return null;
  const allowed = await staffCourseIds();
  if (allowed && allowed.length === 0) return null;

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, email, first_name, last_name, role, created_at")
    .eq("id", userId)
    .maybeSingle<{
      id: string;
      email: string;
      first_name: string | null;
      last_name: string | null;
      role: UserRole;
      created_at: string;
    }>();

  if (error) throw new Error(error.message);
  if (!data) return null;

  if (allowed) {
    const { data: link, error: linkError } = await supabase
      .from("enrollments")
      .select("id")
      .eq("student_id", userId)
      .in("course_id", allowed)
      .limit(1)
      .maybeSingle<{ id: string }>();
    if (linkError) throw new Error(linkError.message);
    if (!link) return null;
  }

  return {
    id: data.id,
    email: data.email,
    firstName: data.first_name,
    lastName: data.last_name,
    displayName: displayName(data.first_name, data.last_name, data.email),
    role: data.role,
    createdAt: data.created_at,
  };
}

export async function listStudentEnrollmentsForRecord(
  userId: string
): Promise<EnrollmentProgressRow[]> {
  return listEnrollmentProgressForStudent(userId);
}

export async function listQuizAttemptsForStudent(
  userId: string,
  options?: { courseId?: string | null }
): Promise<StudentQuizAttemptRow[]> {
  if (!/^[0-9a-f-]{36}$/i.test(userId)) return [];
  const allowed = await staffCourseIds();
  if (allowed && allowed.length === 0) return [];

  const courseFilter = options?.courseId?.trim() || null;
  if (courseFilter && allowed && !allowed.includes(courseFilter)) return [];

  const supabase = await createClient();
  let query = supabase
    .from("quiz_attempts")
    .select(
      `
      id,
      quiz_id,
      course_id,
      attempt_number,
      started_at,
      submitted_at,
      percentage,
      points_earned,
      points_possible,
      passed,
      quizzes:quiz_id ( title ),
      courses:course_id ( title )
    `
    )
    .eq("student_id", userId)
    .order("submitted_at", { ascending: false, nullsFirst: false })
    .order("started_at", { ascending: false })
    .limit(500);

  if (courseFilter) query = query.eq("course_id", courseFilter);
  else if (allowed) query = query.in("course_id", allowed);

  type AttemptJoin = {
    id: string;
    quiz_id: string;
    course_id: string;
    attempt_number: number;
    started_at: string;
    submitted_at: string | null;
    percentage: number | null;
    points_earned: number | null;
    points_possible: number | null;
    passed: boolean | null;
    quizzes: { title: string } | { title: string }[] | null;
    courses: { title: string } | { title: string }[] | null;
  };

  const { data, error } = await query.returns<AttemptJoin[]>();
  if (error) throw new Error(error.message);

  const one = <T,>(value: T | T[] | null): T | null => {
    if (!value) return null;
    return Array.isArray(value) ? value[0] ?? null : value;
  };

  return (data || []).map((row) => {
    const submitted = !!row.submitted_at;
    let outcome: StudentQuizAttemptRow["outcome"] = "in_progress";
    if (submitted) {
      outcome = row.passed ? "passed" : "not_passed";
    }
    return {
      id: row.id,
      quizId: row.quiz_id,
      quizTitle: one(row.quizzes)?.title || "Quiz",
      courseId: row.course_id,
      courseTitle: one(row.courses)?.title || "Course",
      attemptNumber: row.attempt_number,
      startedAt: row.started_at,
      submittedAt: row.submitted_at,
      percentage: row.percentage,
      pointsEarned: row.points_earned,
      pointsPossible: row.points_possible,
      passed: row.passed,
      outcome,
    };
  });
}
