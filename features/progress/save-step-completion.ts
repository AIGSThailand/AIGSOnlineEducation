import { revalidatePath } from "next/cache";
import type { createClient } from "@/lib/supabase/server";
import type { CoursePlayerData, PlayerStep } from "@/features/player/types";
import type { ActionResult } from "@/features/curriculum/types";

/** Persist an authorized step supplied by the course player. */
export async function saveStepCompletion(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  player: CoursePlayerData,
  step: PlayerStep,
  completed: boolean
): Promise<ActionResult<{ completed: boolean }>> {
  const { courseId } = player;
  const { kind, contentId } = step;
  const completedAt = completed ? new Date().toISOString() : null;
  const resolvedStepId = step.stepId;

  if (kind === "lesson") {
    const { error } = await supabase.from("lesson_progress").upsert(
      {
        student_id: userId,
        course_id: courseId,
        lesson_id: contentId,
        completed,
        completed_at: completedAt,
      } as never,
      { onConflict: "student_id,lesson_id" }
    );
    if (error) {
      return { success: false, error: error.message };
    }
  }

  if (resolvedStepId) {
    const { error } = await supabase.from("step_progress").upsert(
      {
        student_id: userId,
        course_id: courseId,
        course_step_id: resolvedStepId,
        completed,
        completed_at: completedAt,
      } as never,
      { onConflict: "student_id,course_step_id" }
    );
    if (error) {
      return { success: false, error: error.message };
    }
  }

  // Auto-issue certificates when the course is fully complete.
  if (completed) {
    try {
      const completedKeys = new Set(player.completedKeys);
      completedKeys.add(step.key);
      const allDone =
        player.flatSteps.length > 0 &&
        player.flatSteps.every((s) => completedKeys.has(s.key));
      if (allDone) {
        const { issueCourseCertificatesForStudent } = await import(
          "@/features/certificates/issue"
        );
        await issueCourseCertificatesForStudent(userId, courseId);
        revalidatePath("/student/certificates");
        revalidatePath("/student/dashboard");
      }
    } catch (err) {
      console.error("[toggleStepCompleteAction] certificate issue", err);
    }
  }

  revalidatePath(`/courses/${courseId}`, "layout");
  return { success: true, data: { completed } };
}
