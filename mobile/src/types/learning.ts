/** Minimal DTOs for the learning-first beta (align with web player later). */

export type EnrolledCourse = {
  id: string;
  title: string;
  thumbnailUrl?: string | null;
  progressPercent: number;
  resumeLabel?: string | null;
  resumeHref?: string | null;
};

export type PlayerStepKind = "lesson" | "quiz";

export type PlayerStep = {
  key: string;
  kind: PlayerStepKind;
  contentId: string;
  title: string;
  locked?: boolean;
  completed?: boolean;
};

export type LessonDetail = {
  id: string;
  title: string;
  contentHtml?: string | null;
  videoUrl?: string | null;
  transcript?: string | null;
};
