"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { resendStudentInviteAction } from "@/features/students/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function StudentRecordActions({
  userId,
  emailConfirmed,
}: {
  userId: string;
  emailConfirmed: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [open, setOpen] = useState(false);

  if (emailConfirmed) return null;

  const submit = () => {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const result = await resendStudentInviteAction({ userId, reason });
      if (!result.success) {
        setError(result.error);
        return;
      }
      setSuccess("Invite / confirmation email resent.");
      setReason("");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <div className="rounded-sm border border-amber-200 bg-amber-50 px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-amber-900">
          Email not confirmed — student may still need the invite link.
        </p>
        <Button type="button" size="sm" variant="outline" onClick={() => setOpen((v) => !v)}>
          {open ? "Cancel" : "Resend invite"}
        </Button>
      </div>

      {open ? (
        <div className="mt-3 space-y-3 border-t border-amber-200 pt-3">
          <div>
            <Label htmlFor="resend-reason">Reason (required for audit)</Label>
            <Input
              id="resend-reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Student did not receive invite email"
            />
          </div>
          <Button type="button" size="sm" isLoading={pending} onClick={submit}>
            Send invite email
          </Button>
        </div>
      ) : null}

      {error ? (
        <Alert variant="error" title="Resend failed" className="mt-3">
          {error}
        </Alert>
      ) : null}
      {success ? (
        <Alert variant="success" title="Sent" className="mt-3">
          {success}
        </Alert>
      ) : null}
    </div>
  );
}
