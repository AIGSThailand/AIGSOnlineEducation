"use client";

import { LessonVideo } from "@/components/courses/lesson-video";
import { RichContent } from "@/components/courses/rich-content";
import type { LessonResourceItem } from "@/components/courses/lesson-resources-list";
import { lessonSidePanelsAvailable } from "@/components/player/lesson-side-panels";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";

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
}: LessonWorkspaceProps) {
  const hasVideo = Boolean(media.videoUrl?.trim());

  return (
    <div className={cn("space-y-6", className)}>
      {showMediaChrome && hasVideo ? (
        <LessonVideo
          url={media.videoUrl!.trim()}
          title={media.title}
          posterUrl={media.posterUrl?.trim() || undefined}
          captionsUrl={media.captionsUrl?.trim() || undefined}
        />
      ) : null}

      {children}

      {showMediaChrome ? (
        <RichContent html={contentHtml} fallback={contentFallback} />
      ) : null}
    </div>
  );
}

export { lessonSidePanelsAvailable };
