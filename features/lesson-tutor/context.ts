import { createClient } from "@/lib/supabase/server";
import { wordpressContentToPlainText } from "@/lib/utils/wordpress-content";
import { LESSON_TUTOR_CONTEXT_MAX_CHARS } from "./config";

export type LessonTutorContext = {
  courseTitle: string;
  lessonTitle: string;
  lessonText: string;
};

type CourseTitleRow = { id: string; title: string };
type LessonTutorRow = {
  id: string;
  title: string;
  content: string | null;
  video_transcript: string | null;
  course_id: string;
};

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

/**
 * Load lesson title/body/transcript for the tutor via the signed-in user's client (RLS applies).
 */
export async function loadLessonTutorContext(
  courseId: string,
  lessonId: string
): Promise<LessonTutorContext | null> {
  const supabase = await createClient();

  const [{ data: course }, { data: lesson }] = await Promise.all([
    supabase
      .from("courses")
      .select("id, title")
      .eq("id", courseId)
      .returns<CourseTitleRow[]>()
      .maybeSingle(),
    supabase
      .from("lessons")
      .select("id, title, content, video_transcript, course_id")
      .eq("id", lessonId)
      .returns<LessonTutorRow[]>()
      .maybeSingle(),
  ]);

  if (!course || !lesson) return null;
  if (lesson.course_id !== courseId) return null;

  const body = wordpressContentToPlainText(lesson.content);
  const transcript = (lesson.video_transcript || "").trim();
  const parts = [
    body ? `Notes:\n${body}` : "",
    transcript ? `Transcript:\n${transcript}` : "",
  ].filter(Boolean);

  return {
    courseTitle: course.title,
    lessonTitle: lesson.title,
    lessonText: truncate(parts.join("\n\n"), LESSON_TUTOR_CONTEXT_MAX_CHARS),
  };
}
