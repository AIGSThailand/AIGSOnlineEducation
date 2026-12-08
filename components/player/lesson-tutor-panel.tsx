"use client";

import { useState, useTransition } from "react";
import { Loader2, Send } from "lucide-react";
import { askLessonTutorAction } from "@/features/lesson-tutor/actions";
import type { TutorCitation } from "@/features/lesson-tutor/schema";
import { cn } from "@/lib/utils";

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  content: string;
  citations?: TutorCitation[];
};

type LessonTutorPanelProps = {
  courseId: string;
  lessonId: string;
  className?: string;
};

export function LessonTutorPanel({ courseId, lessonId, className }: LessonTutorPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [question, setQuestion] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const text = question.trim();
    if (!text || isPending) return;

    const userMessage: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    setMessages((prev) => [...prev, userMessage]);
    setQuestion("");
    setError(null);

    startTransition(async () => {
      const history = [...messages, userMessage].slice(-6).map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const result = await askLessonTutorAction({
        courseId,
        lessonId,
        question: text,
        history: history.slice(0, -1),
      });

      if (!result.success) {
        setError(result.error);
        return;
      }

      setRemaining(result.remainingThisHour);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: result.answer,
          citations: result.citations,
        },
      ]);
    });
  }

  return (
    <div className={cn("flex h-full min-h-[16rem] flex-col", className)}>
      <p className="mb-3 text-xs leading-5 text-[var(--text-secondary)]">
        Ask about this lesson. Answers use only this lesson’s notes and transcript.
      </p>

      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-1">
        {messages.length === 0 ? (
          <p className="rounded-sm border border-dashed border-[var(--border)] bg-[var(--surface-muted)] px-3 py-4 text-sm text-[var(--text-secondary)]">
            Example: “What are the main points in this lesson?”
          </p>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={cn(
                "rounded-sm border px-3 py-2 text-sm leading-6",
                message.role === "user"
                  ? "border-[var(--border-strong)] bg-white"
                  : "border-[var(--border)] bg-[var(--surface-muted)]"
              )}
            >
              <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-[var(--text-secondary)]">
                {message.role === "user" ? "You" : "Tutor"}
              </p>
              <p className="whitespace-pre-wrap text-[var(--text-primary)]">{message.content}</p>
              {message.citations && message.citations.length > 0 ? (
                <ul className="mt-2 space-y-1 border-t border-[var(--border)] pt-2">
                  {message.citations.map((citation, index) => (
                    <li
                      key={`${message.id}-c-${index}`}
                      className="text-xs italic leading-5 text-[var(--text-secondary)]"
                    >
                      “{citation.excerpt}”
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ))
        )}
      </div>

      {error ? (
        <p className="mt-3 text-sm text-rose-700" role="alert">
          {error}
        </p>
      ) : null}
      {remaining != null ? (
        <p className="mt-2 text-xs text-[var(--text-secondary)]">
          {remaining} question{remaining === 1 ? "" : "s"} left this hour
        </p>
      ) : null}

      <form onSubmit={onSubmit} className="mt-3 flex gap-2 border-t border-[var(--border)] pt-3">
        <label htmlFor="lesson-tutor-question" className="sr-only">
          Ask about this lesson
        </label>
        <input
          id="lesson-tutor-question"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          maxLength={1000}
          disabled={isPending}
          placeholder="Ask a question…"
          className="min-h-11 min-w-0 flex-1 rounded-sm border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--text-primary)] outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={isPending || !question.trim()}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm bg-[var(--brand-primary)] text-white hover:bg-[var(--brand-primary-hover)] disabled:opacity-50"
          aria-label="Send question"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
          ) : (
            <Send className="h-4 w-4" aria-hidden />
          )}
        </button>
      </form>
    </div>
  );
}
