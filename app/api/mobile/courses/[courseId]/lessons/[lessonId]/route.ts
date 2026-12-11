import { z } from "zod";
import { findStepByContent } from "@/features/player/build-player";
import { getMobilePlayer, mobilePlayerJson as json } from "@/features/player/mobile-player";
import { saveStepCompletion } from "@/features/progress/save-step-completion";
import { wordpressContentToHtml, wordpressContentToPlainText } from "@/lib/utils/wordpress-content";
import type { Database } from "@/types/database.types";
import type { MobileLesson } from "@/types/mobile-lesson";

type RouteContext = { params: { courseId: string; lessonId: string } };
type LessonRow = Database["public"]["Tables"]["lessons"]["Row"] & { completion_type?: string | null };

async function loadLesson(request: Request, { courseId, lessonId }: RouteContext["params"]) {
  const context = await getMobilePlayer(request, courseId);
  if (context instanceof Response) return context;
  if (!z.string().uuid().safeParse(lessonId).success) return json({ error: "Lesson not found." }, 404);

  const step = findStepByContent(context.player.flatSteps, "lesson", lessonId);
  if (!step) return json({ error: "Lesson not found." }, 404);
  if (context.locked.has(step.key)) {
    return json({ error: "Complete the previous steps to unlock this lesson." }, 403);
  }

  const { data: lesson, error } = await context.supabase
    .from("lessons")
    .select("*")
    .eq("id", lessonId)
    .maybeSingle<LessonRow>();
  if (error) throw error;
  if (!lesson) return json({ error: "Lesson not found." }, 404);
  return { ...context, step, lesson, canComplete: (lesson.completion_type ?? "manual") === "manual" };
}

function nativeVideo(value: string | null): MobileLesson["video"] {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password) return null;
    if (url.pathname.startsWith("/api/media/")) return null;
    const hls = /\.m3u8$/i.test(url.pathname);
    return hls || /\.mp4$/i.test(url.pathname) ? { url: url.href, hls } : null;
  } catch {
    return null;
  }
}

export async function GET(request: Request, { params }: RouteContext) {
  try {
    const context = await loadLesson(request, params);
    if (context instanceof Response) return context;
    const { lesson, step, completed, canComplete } = context;
    const paragraphs = wordpressContentToHtml(lesson.content)
      .split(/<\/(?:p|div|h[1-6]|li|blockquote)>|<br\s*\/?>|\n\s*\n/i)
      .map(wordpressContentToPlainText)
      .filter(Boolean);
    return json<MobileLesson>({
      title: step.title,
      href: step.href,
      paragraphs,
      video: nativeVideo(lesson.video_url),
      hasVideo: Boolean(lesson.video_url),
      completed: completed.has(step.key),
      canComplete,
    });
  } catch {
    return json({ error: "The lesson could not be loaded. Try again." }, 500);
  }
}

export async function POST(request: Request, { params }: RouteContext) {
  try {
    const context = await loadLesson(request, params);
    if (context instanceof Response) return context;
    const { supabase, user, player, step, canComplete } = context;
    if (!canComplete) {
      return json({ error: "Open this lesson on the website to meet its completion requirements." }, 409);
    }
    const result = await saveStepCompletion(supabase, user.id, player, step, true);
    if (!result.success) return json({ error: "Progress could not be saved. Try again." }, 500);
    return json(result.data);
  } catch {
    return json({ error: "Progress could not be saved. Try again." }, 500);
  }
}
