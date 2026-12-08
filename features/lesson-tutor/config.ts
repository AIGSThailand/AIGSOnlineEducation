/** Feature flag: tutor is off unless explicitly enabled. */
export function isLessonTutorEnabled(): boolean {
  return process.env.LESSON_TUTOR_ENABLED === "true";
}

export function getLessonTutorModel(): string {
  return process.env.OPENAI_LESSON_TUTOR_MODEL?.trim() || "gpt-4o-mini";
}

export function getOpenAiApiKey(): string | null {
  const key = process.env.OPENAI_API_KEY?.trim();
  return key || null;
}

export const LESSON_TUTOR_RATE_LIMIT_PER_HOUR = 20;
export const LESSON_TUTOR_CONTEXT_MAX_CHARS = 12_000;
