"use server";

import { createClient } from "@/lib/supabase/server";
import { canAccessCourse, getCurrentUser } from "@/lib/auth/permissions";
import { canManageCourse } from "@/features/courses/permissions";
import { getCoursePlayerData } from "@/features/player/queries";
import { findStepByContent, lockedStepKeys } from "@/features/player/build-player";
import { toggleStepCompleteSchema } from "./schema";
import { saveStepCompletion } from "./save-step-completion";
import type { ActionResult } from "@/features/curriculum/types";

export async function toggleStepCompleteAction(
  input: unknown
): Promise<ActionResult<{ completed: boolean }>> {
  const parsed = toggleStepCompleteSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.errors[0]?.message || "Invalid progress data." };
  }

  const user = await getCurrentUser();
  if (!user) {
    return { success: false, error: "You must be signed in." };
  }

  const { courseId, kind, contentId, stepId, completed } = parsed.data;

  if (!(await canAccessCourse(courseId))) {
    return { success: false, error: "You do not have access to this course." };
  }

  const player = await getCoursePlayerData(courseId, user.id);
  if (!player) {
    return { success: false, error: "Course not found." };
  }

  const step = stepId
    ? player.flatSteps.find((item) => item.stepId === stepId && item.kind === kind && item.contentId === contentId)
    : findStepByContent(player.flatSteps, kind, contentId);
  if (!step) {
    return { success: false, error: "This step is not in the course." };
  }

  const bypass = await canManageCourse(courseId);
  const locked = lockedStepKeys(
    player.flatSteps,
    new Set(player.completedKeys),
    player.progressionType === "linear",
    bypass
  );

  if (completed && locked.has(step.key)) {
    return { success: false, error: "Complete previous steps first." };
  }

  const supabase = await createClient();
  return saveStepCompletion(supabase, user.id, player, step, completed);
}
