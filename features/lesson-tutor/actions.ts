"use server";

import OpenAI from "openai";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser, canAccessCourse } from "@/lib/auth/permissions";
import { canManageCourse } from "@/features/courses/permissions";
import { getCoursePlayerData } from "@/features/player/queries";
import { findStepByContent, lockedStepKeys } from "@/features/player/build-player";
import {
  getLessonTutorModel,
  getOpenAiApiKey,
  isLessonTutorEnabled,
  LESSON_TUTOR_RATE_LIMIT_PER_HOUR,
} from "./config";
import { loadLessonTutorContext } from "./context";
import { buildLessonTutorSystemPrompt } from "./prompt";
import {
  askLessonTutorSchema,
  tutorModelResponseSchema,
  type TutorCitation,
} from "./schema";

export type AskLessonTutorResult =
  | {
      success: true;
      answer: string;
      citations: TutorCitation[];
      remainingThisHour: number;
    }
  | { success: false; error: string };

async function authorizeTutor(courseId: string, lessonId: string) {
  const user = await getCurrentUser();
  if (!user) throw new Error("Sign in to use the lesson tutor.");

  const staff = await canManageCourse(courseId);
  if (!staff && !(await canAccessCourse(courseId))) {
    throw new Error("Course access is required.");
  }

  const player = await getCoursePlayerData(courseId, user.id);
  const step = player && findStepByContent(player.flatSteps, "lesson", lessonId);
  if (!player || !step) throw new Error("Lesson not found.");

  if (
    lockedStepKeys(
      player.flatSteps,
      new Set(player.completedKeys),
      player.progressionType === "linear",
      staff
    ).has(step.key)
  ) {
    throw new Error("Complete previous lessons first.");
  }

  return { user, courseId, lessonId };
}

function parseModelJson(raw: string) {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)```$/i);
  const payload = fenced ? fenced[1].trim() : trimmed;
  let parsed: unknown;
  try {
    parsed = JSON.parse(payload);
  } catch {
    return tutorModelResponseSchema.safeParse({
      answer: trimmed,
      citations: [],
    });
  }
  return tutorModelResponseSchema.safeParse(parsed);
}

export async function askLessonTutorAction(input: unknown): Promise<AskLessonTutorResult> {
  if (!isLessonTutorEnabled()) {
    return { success: false, error: "The lesson tutor is not enabled on this environment." };
  }

  const apiKey = getOpenAiApiKey();
  if (!apiKey) {
    return { success: false, error: "The lesson tutor is not configured." };
  }

  const parsed = askLessonTutorSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "Enter a question of 1–1,000 characters." };
  }

  try {
    const { user, courseId, lessonId } = await authorizeTutor(
      parsed.data.courseId,
      parsed.data.lessonId
    );
    const supabase = await createClient();

    const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const { count: recentCount, error: countError } = await supabase
      .from("lesson_tutor_turns")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .gte("created_at", since);

    if (countError) {
      return { success: false, error: "Unable to check tutor usage. Please try again." };
    }

    const used = recentCount ?? 0;
    if (used >= LESSON_TUTOR_RATE_LIMIT_PER_HOUR) {
      return {
        success: false,
        error: `You have reached the limit of ${LESSON_TUTOR_RATE_LIMIT_PER_HOUR} questions per hour.`,
      };
    }

    const context = await loadLessonTutorContext(courseId, lessonId);
    if (!context) {
      return { success: false, error: "Lesson content is unavailable." };
    }

    const model = getLessonTutorModel();
    const openai = new OpenAI({ apiKey });
    const history = parsed.data.history.slice(-6).map((item) => ({
      role: item.role,
      content: item.content,
    }));

    const completion = await openai.chat.completions.create({
      model,
      temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: buildLessonTutorSystemPrompt({
            courseTitle: context.courseTitle,
            lessonTitle: context.lessonTitle,
            lessonText: context.lessonText,
          }),
        },
        ...history,
        { role: "user", content: parsed.data.question },
      ],
    });

    const raw = completion.choices[0]?.message?.content?.trim() || "";
    if (!raw) {
      return { success: false, error: "The tutor returned an empty response. Please retry." };
    }

    const modelParsed = parseModelJson(raw);
    if (!modelParsed.success) {
      return { success: false, error: "The tutor response could not be read. Please retry." };
    }

    const answer = modelParsed.data.answer;
    const citations = modelParsed.data.citations;
    const tokenUsage = {
      prompt_tokens: completion.usage?.prompt_tokens ?? null,
      completion_tokens: completion.usage?.completion_tokens ?? null,
      total_tokens: completion.usage?.total_tokens ?? null,
    };

    const { error: insertError } = await supabase.from("lesson_tutor_turns").insert({
      user_id: user.id,
      course_id: courseId,
      lesson_id: lessonId,
      question: parsed.data.question,
      answer,
      citations,
      model,
      token_usage: tokenUsage,
    } as never);

    if (insertError) {
      console.error("[lesson-tutor] failed to log turn", insertError.message);
    }

    return {
      success: true,
      answer,
      citations,
      remainingThisHour: Math.max(0, LESSON_TUTOR_RATE_LIMIT_PER_HOUR - used - 1),
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unable to reach the lesson tutor.";
    if (
      message.includes("Sign in") ||
      message.includes("Course access") ||
      message.includes("Lesson not found") ||
      message.includes("Complete previous")
    ) {
      return { success: false, error: message };
    }
    console.error("[lesson-tutor]", message);
    return { success: false, error: "Unable to reach the lesson tutor. Please try again." };
  }
}

/** Server-readable flag for RSC pages (never exposes the API key). */
export async function getLessonTutorUiFlags(): Promise<{ enabled: boolean }> {
  return { enabled: isLessonTutorEnabled() && Boolean(getOpenAiApiKey()) };
}
