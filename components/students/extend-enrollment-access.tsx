"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { extendStudentEnrollmentAction } from "@/features/students/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDateTime } from "@/lib/utils";

function toDatetimeLocalValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function defaultExtendDatetime(current: string | null): string {
  if (current) {
    const d = new Date(current);
    if (!Number.isNaN(d.getTime())) {
      d.setDate(d.getDate() + 30);
      return toDatetimeLocalValue(d.toISOString());
    }
  }
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return toDatetimeLocalValue(d.toISOString());
}

export function ExtendEnrollmentAccess({
  enrollmentId,
  studentId,
  expiresAt,
}: {
  enrollmentId: string;
  studentId: string;
  expiresAt: string | null;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [expiresLocal, setExpiresLocal] = useState(() => defaultExtendDatetime(expiresAt));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const apply = (clear: boolean) => {
    setError(null);
    setSuccess(null);
    startTransition(async () => {
      const result = await extendStudentEnrollmentAction({
        enrollmentId,
        studentId,
        expiresAt: clear ? null : new Date(expiresLocal).toISOString(),
        reason,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      setSuccess(clear ? "Expiration cleared." : "Access extended.");
      setReason("");
      setOpen(false);
      router.refresh();
    });
  };

  return (
    <div className="text-right">
      <button
        type="button"
        className="text-xs font-semibold text-brand-600 hover:text-brand-700"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Close" : "Extend access"}
      </button>
      {expiresAt ? (
        <div className="mt-0.5 text-[11px] text-slate-500">Exp {formatDateTime(expiresAt)}</div>
      ) : (
        <div className="mt-0.5 text-[11px] text-slate-400">No expiry</div>
      )}

      {open ? (
        <div className="mt-2 space-y-2 rounded-sm border border-[var(--border)] bg-slate-50 p-3 text-left">
          <div>
            <Label htmlFor={`ext-${enrollmentId}`}>New expiration</Label>
            <Input
              id={`ext-${enrollmentId}`}
              type="datetime-local"
              value={expiresLocal}
              onChange={(e) => setExpiresLocal(e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor={`reason-${enrollmentId}`}>Reason (audit)</Label>
            <Input
              id={`reason-${enrollmentId}`}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Paid cash extension at reception"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" size="sm" isLoading={pending} onClick={() => apply(false)}>
              Save
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              isLoading={pending}
              onClick={() => apply(true)}
            >
              Clear expiry
            </Button>
          </div>
          {error ? (
            <Alert variant="error" title="Update failed">
              {error}
            </Alert>
          ) : null}
          {success ? (
            <Alert variant="success" title="Updated">
              {success}
            </Alert>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
