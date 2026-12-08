import { z } from "zod";

export const tutorHistoryItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().trim().min(1).max(4000),
});

export const askLessonTutorSchema = z.object({
  courseId: z.string().uuid(),
  lessonId: z.string().uuid(),
  question: z.string().trim().min(1).max(1000),
  history: z.array(tutorHistoryItemSchema).max(8).optional().default([]),
});

export type AskLessonTutorInput = z.infer<typeof askLessonTutorSchema>;

export const tutorCitationSchema = z.object({
  excerpt: z.string().trim().min(1).max(400),
});

export const tutorModelResponseSchema = z.object({
  answer: z.string().trim().min(1),
  citations: z.array(tutorCitationSchema).max(5).default([]),
});

export type TutorCitation = z.infer<typeof tutorCitationSchema>;
