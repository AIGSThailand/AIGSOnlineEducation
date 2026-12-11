"use client";

import { useCallback, useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LessonVideo } from "@/components/courses/lesson-video";
import { RichContent } from "@/components/courses/rich-content";
import type { LessonResourceItem } from "@/components/courses/lesson-resources-list";
import { lessonSidePanelsAvailable } from "@/components/player/lesson-side-panels";
import { toggleStepCompleteAction } from "@/features/progress/actions";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import type { PlayerStep } from "@/features/player/types";

export type LessonWorkspaceMedia = {
  videoUrl?: string | null;
  title: string;
  posterUrl?: string | null;
  captionsUrl?: string | null;
  transcript?: string | null;
};

interface LessonWorkspaceProps {
  media: LessonWorkspaceMedia;
  contentHtml?: string | null;
  contentFallback?: string;
  resources?: LessonResourceItem[];
  /** Kept for callers; tools live in CoursePlayer right rail / mobile sheet. */
  tutor?: { courseId: string; lessonId: string } | null;
  /** When false, only render center column (quiz / locked messages). */
  showMediaChrome?: boolean;
  children?: ReactNode;
  className?: string;
  /** Enables video resume + optional auto-complete for this lesson step. */
  progress?: {
    courseId: string;
    lessonId: string;
    step: PlayerStep;
    completed: boolean;
    /** Lesson completion_type from DB (e.g. video_watch). */
    completionType?: string | null;
    /** 0–100 watch requirement when completionType is video_watch. */
    videoWatchPercentage?: number | null;
  } | null;
}

/**
 * Center lesson body only: video → notes.
 * Tools (transcript / resources / ask) render in CoursePlayer’s right rail or mobile sheet.
 */
export function LessonWorkspace({
  media,
  contentHtml,
  contentFallback = "No supplementary notes for this lesson.",
  showMediaChrome = true,
  children,
  className,
  progress = null,
}: LessonWorkspaceProps) {
  const hasVideo = Boolean(media.videoUrl?.trim());
  const router = useRouter();
  const [, startTransition] = useTransition();
  const completingRef = useRef(false);

  const markComplete = useCallback(() => {
    if (!progress || progress.completed || completingRef.current) return;
    completingRef.current = true;
    startTransition(async () => {
      const result = await toggleStepCompleteAction({
        courseId: progress.courseId,
        kind: progress.step.kind,
        contentId: progress.step.contentId,
        stepId: progress.step.stepId,
        completed: true,
      });
      if (result.success) router.refresh();
      else completingRef.current = false;
    });
  }, [progress, router]);

  const watchThreshold =
    progress?.completionType === "video_watch"
      ? Math.min(100, Math.max(1, progress.videoWatchPercentage ?? 90)) / 100
      : undefined;

  return (
    <div className={cn("space-y-6", className)}>
      {showMediaChrome && hasVideo ? (
        <LessonVideo
          url={media.videoUrl!.trim()}
          title={media.title}
          posterUrl={media.posterUrl?.trim() || undefined}
          captionsUrl={media.captionsUrl?.trim() || undefined}
          storageKey={
            progress
              ? `aigs:video-pos:${progress.courseId}:${progress.lessonId}`
              : null
          }
          watchThreshold={watchThreshold}
          onWatchThresholdReached={
            progress?.completionType === "video_watch" ? markComplete : undefined
          }
          onEnded={markComplete}
        />
      ) : null}

      {children}

      {showMediaChrome ? (
        <RichContent
          html={contentHtml}
          fallback={contentFallback}
          className="mx-auto max-w-[72ch] text-base leading-relaxed sm:text-lg"
        />
      ) : null}
    </div>
  );
}

export { lessonSidePanelsAvailable };
