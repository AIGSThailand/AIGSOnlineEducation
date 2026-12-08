import { lockedStepKeys } from "./build-player";
import { getCoursePlayerData } from "./queries";
import type { CoursePlayerData } from "./types";

export function getLearningResume(player: CoursePlayerData) {
  const completed = new Set(player.completedKeys);
  const locked = lockedStepKeys(
    player.flatSteps,
    completed,
    player.progressionType === "linear",
    false
  );
  const done = player.flatSteps.filter((step) => completed.has(step.key)).length;
  const next = player.flatSteps.find((step) => !completed.has(step.key) && !locked.has(step.key));
  return {
    next: next || player.flatSteps[0] || null,
    completed: done,
    total: player.flatSteps.length,
    percent: player.flatSteps.length ? Math.round((done / player.flatSteps.length) * 100) : 0,
    finished: player.flatSteps.length > 0 && done === player.flatSteps.length,
  };
}

export type CourseResumeCta = {
  href: string;
  label: string;
  percent: number;
  completed: number;
  total: number;
  finished: boolean;
  nextTitle: string | null;
};

/** Shared Continue / Start / Review CTA for enrolled learners. */
export async function getCourseResumeCta(
  courseId: string,
  studentId: string
): Promise<CourseResumeCta | null> {
  const player = await getCoursePlayerData(courseId, studentId);
  if (!player) return null;
  const resume = getLearningResume(player);
  return {
    href: resume.next?.href || `/courses/${courseId}`,
    label: resume.finished
      ? "Review course"
      : resume.completed > 0
        ? "Continue learning"
        : "Start learning",
    percent: resume.percent,
    completed: resume.completed,
    total: resume.total,
    finished: resume.finished,
    nextTitle: resume.next?.title ?? null,
  };
}
