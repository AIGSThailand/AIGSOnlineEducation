import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, canAccessCourse } from "@/lib/auth/permissions";
import { getPublicLessonPreview } from "@/features/lessons/preview";
import { LessonPreview } from "@/components/player/lesson-preview";
import Link from "next/link";
import { canManageCourse } from "@/features/courses/permissions";
import { getCoursePlayerData } from "@/features/player/queries";
import { findStepByContent, lockedStepKeys } from "@/features/player/build-player";
import { CoursePlayer } from "@/components/player/course-player";
import { LessonWorkspace } from "@/components/player/lesson-workspace";
import { Card } from "@/components/ui/card";
import { getLessonTutorUiFlags } from "@/features/lesson-tutor/actions";
import type { Database } from "@/types/database.types";

type LessonRow = Database["public"]["Tables"]["lessons"]["Row"] & {
  video_thumbnail_url?: string | null;
  video_transcript?: string | null;
  video_captions_url?: string | null;
  completion_type?: string | null;
  completion_settings?: Record<string, unknown> | null;
};

interface LessonPageProps {
  searchParams?: { audience?: string; from?: string };
  params: {
    courseId: string;
    lessonId: string;
  };
}

export default async function LessonPage({ params, searchParams }: LessonPageProps) {
  const { courseId, lessonId } = params;
  const user = await getCurrentUser();
  if (!user && searchParams?.from === "app") {
    const destination = `/courses/${courseId}/lessons/${lessonId}`;
    redirect({ href: `/login?redirect=${encodeURIComponent(destination)}`, locale: await getLocale() });
  }
  const visitorReview = searchParams?.audience === "visitor" && (await canManageCourse(courseId));

  const hasAccess = await canAccessCourse(courseId);
  if (!hasAccess || !user || visitorReview) {
    const preview = await getPublicLessonPreview(courseId, lessonId);
    if (preview)
      return <LessonPreview courseId={courseId} preview={preview} visitorReview={visitorReview} />;
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <Card className="p-8">
          <h2 className="text-xl font-bold text-slate-900">Access Restricted</h2>
          <p className="mt-2 text-sm text-slate-600">
            You need an active enrollment in this course to access its lessons.
          </p>
          <Link
            href={`/courses/${courseId}`}
            className="mt-4 inline-block font-bold text-brand-700"
          >
            View course and enrollment options
          </Link>
        </Card>
      </div>
    );
  }

  const player = await getCoursePlayerData(courseId, user.id);
  if (!player) notFound();

  const current = findStepByContent(player.flatSteps, "lesson", lessonId);
  if (!current) notFound();

  const bypass = await canManageCourse(courseId);
  const lockedKeys = lockedStepKeys(
    player.flatSteps,
    new Set(player.completedKeys),
    player.progressionType === "linear",
    bypass
  );
  const isLocked = lockedKeys.has(current.key);

  const supabase = await createClient();
  const { data: lesson } = await supabase
    .from("lessons")
    .select("*")
    .eq("id", lessonId)
    .maybeSingle<LessonRow>();

  if (!lesson) notFound();

  const { data: resourceRows } = isLocked
    ? { data: null }
    : await supabase
        .from("lesson_resources")
        .select("id, resource_type, title, url, is_downloadable, position")
        .eq("lesson_id", lessonId)
        .order("position", { ascending: true })
        .returns<
          Array<{
            id: string;
            resource_type: string;
            title: string;
            url: string | null;
            is_downloadable: boolean;
            position: number;
          }>
        >();

  const resources = (resourceRows || []).map((r) => ({
    id: r.id,
    resourceType: r.resource_type,
    title: r.title,
    url: r.url,
    isDownloadable: r.is_downloadable,
  }));

  const transcript = lesson.video_transcript ?? null;
  const tutorFlags = await getLessonTutorUiFlags();
  const tutor =
    !isLocked && tutorFlags.enabled ? { courseId, lessonId } : null;

  const notes = !isLocked ? { courseId, lessonId } : null;
  const qa = !isLocked
    ? { courseId, lessonId, title: lesson.title }
    : null;

  return (
    <CoursePlayer
      player={player}
      current={current}
      lockedKeys={Array.from(lockedKeys)}
      canToggleComplete={!isLocked}
      transcript={isLocked ? null : transcript}
      resources={isLocked ? [] : resources}
      tutor={tutor}
      notes={notes}
      qa={qa}
    >
      {isLocked ? (
        <p className="rounded-sm border border-[var(--border)] bg-[var(--surface-muted)] px-4 py-6 text-sm text-slate-600">
          Complete the previous steps to unlock this lesson.
        </p>
      ) : (
        <LessonWorkspace
          media={{
            videoUrl: lesson.video_url,
            title: lesson.title,
            posterUrl: lesson.video_thumbnail_url,
            captionsUrl: lesson.video_captions_url,
            transcript,
          }}
          contentHtml={lesson.content}
          progress={{
            courseId,
            lessonId,
            step: current,
            completed: player.completedKeys.includes(current.key),
            completionType: lesson.completion_type ?? "manual",
            videoWatchPercentage:
              typeof lesson.completion_settings?.videoWatchPercentage === "number"
                ? lesson.completion_settings.videoWatchPercentage
                : 90,
          }}
        />
      )}
    </CoursePlayer>
  );
}
