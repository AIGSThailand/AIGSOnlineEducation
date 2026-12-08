import { requireSupabase } from "./supabase";
import type { EnrolledCourse } from "../types/learning";

type EnrollmentRow = {
  status: string;
  course:
    | {
        id: string;
        title: string;
        thumbnail_url: string | null;
      }
    | {
        id: string;
        title: string;
        thumbnail_url: string | null;
      }[]
    | null;
};

/** Load the signed-in student's enrolled courses (RLS-scoped). */
export async function fetchEnrolledCourses(userId: string): Promise<EnrolledCourse[]> {
  const supabase = requireSupabase();
  const { data, error } = await supabase
    .from("enrollments")
    .select(
      `
      status,
      course:courses(
        id,
        title,
        thumbnail_url
      )
    `
    )
    .eq("student_id", userId)
    .in("status", ["active", "completed"]);

  if (error) throw error;

  const rows = (data as EnrollmentRow[] | null) ?? [];
  const courses: EnrolledCourse[] = [];
  for (const row of rows) {
    const course = Array.isArray(row.course) ? row.course[0] : row.course;
    if (!course) continue;
    courses.push({
      id: course.id,
      title: course.title,
      thumbnailUrl: course.thumbnail_url,
      progressPercent: 0,
      resumeLabel: row.status === "completed" ? "Review" : "Continue",
    });
  }
  return courses;
}
