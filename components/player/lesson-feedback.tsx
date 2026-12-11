"use client";

import { useId, useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Link } from "@/i18n/navigation";
import { submitLessonFeedbackAction } from "@/features/support/actions";
import { lessonFeedbackCategorySchema } from "@/features/support/schema";

export function LessonFeedback({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const t = useTranslations("LessonFeedback");
  const id = useId();
  const [ticketId, setTicketId] = useState<string>();
  const [error, setError] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const fields = new FormData(event.currentTarget);
    setError(false);
    setPending(true);
    try {
      const result = await submitLessonFeedbackAction({
        courseId,
        lessonId,
        category: fields.get("category"),
        message: fields.get("message"),
      });
      if (result.success && result.data) setTicketId(result.data.id);
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setPending(false);
    }
  }

  return (
    <details className="max-h-full shrink-0 overflow-y-auto border-t border-[var(--border)] p-3">
      <summary className="cursor-pointer text-sm font-semibold text-brand-700">
        {t("share")}
      </summary>
      {ticketId ? (
        <div role="status" className="mt-3 text-sm">
          <p>{t("sent")}</p>
          <Link href={`/student/support/${ticketId}`} className="mt-1 inline-block underline">
            {t("view")}
          </Link>
        </div>
      ) : (
        <form className="mt-3 space-y-3" onSubmit={submit}>
          <p className="text-sm text-[var(--text-secondary)]">{t("context")}</p>
          <div>
            <Label htmlFor={`${id}-category`}>{t("category")}</Label>
            <Select id={`${id}-category`} name="category">
              {lessonFeedbackCategorySchema.options.map((category) => (
                <option key={category} value={category}>
                  {t(category)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor={`${id}-message`}>{t("message")}</Label>
            <textarea
              id={`${id}-message`}
              name="message"
              required
              minLength={5}
              maxLength={4000}
              rows={3}
              className="w-full rounded-sm border border-[var(--border-strong)] bg-[var(--surface)] p-2 text-sm"
            />
          </div>
          {error ? (
            <p role="alert" className="text-sm text-red-700">
              {t("error")}
            </p>
          ) : null}
          <Button type="submit" isLoading={pending}>
            {pending ? t("sending") : t("send")}
          </Button>
        </form>
      )}
    </details>
  );
}
