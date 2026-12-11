"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { createSupportTicketAction } from "@/features/support/actions";
import { cn } from "@/lib/utils";
import type { SupportTicketPriority } from "@/types/database.types";

export function CreateTicketForm({
  plain = false,
  initialSubject = "",
  initialBody = "",
}: {
  plain?: boolean;
  initialSubject?: string;
  initialBody?: string;
}) {
  const router = useRouter();
  const t = useTranslations("StudentSupport");
  const [isPending, startTransition] = useTransition();
  const [subject, setSubject] = useState(initialSubject);
  const [body, setBody] = useState(initialBody);
  const [priority, setPriority] = useState<SupportTicketPriority>("normal");
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createSupportTicketAction({ subject, body, priority });
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.push(`/student/support/${result.data!.id}`);
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      className={cn(
        "space-y-4",
        plain ? "" : "rounded-sm border border-[var(--border)] bg-white p-4"
      )}
    >
      <div>
        <Label htmlFor="ticket-subject">{t("subject")}</Label>
        <Input
          id="ticket-subject"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          required
          minLength={3}
          maxLength={200}
        />
      </div>
      <div>
        <Label htmlFor="ticket-priority">{t("priority")}</Label>
        <Select
          id="ticket-priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value as SupportTicketPriority)}
        >
          <option value="low">{t("low")}</option>
          <option value="normal">{t("normal")}</option>
          <option value="high">{t("high")}</option>
        </Select>
      </div>
      <div>
        <Label htmlFor="ticket-body">{t("message")}</Label>
        <Textarea
          id="ticket-body"
          value={body}
          onChange={(e) => setBody(e.target.value)}
          required
          rows={5}
          minLength={5}
          maxLength={10000}
          className="mt-1"
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <Button
        type="submit"
        isLoading={isPending}
        className={plain ? "rounded-sm font-bold shadow-none" : undefined}
      >
        {isPending ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
