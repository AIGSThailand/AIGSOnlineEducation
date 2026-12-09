"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  createOfflineOrderAction,
  suggestOfflinePriceAction,
} from "@/features/orders/actions";
import type {
  OfflineOrderCatalogOption,
  OfflineOrderStudentOption,
} from "@/features/orders/queries";
import { OFFLINE_PAYMENT_CHANNELS, type OfflinePaymentChannel } from "@/features/orders/types";

const CHANNEL_LABELS: Record<OfflinePaymentChannel, string> = {
  cash: "Cash",
  bank_transfer: "Bank transfer",
  card_pos: "Card (POS)",
  other: "Other",
};

type RecordOfflineOrderFormProps = {
  students: OfflineOrderStudentOption[];
  courses: OfflineOrderCatalogOption[];
  bundles: OfflineOrderCatalogOption[];
};

export function RecordOfflineOrderForm({
  students,
  courses,
  bundles,
}: RecordOfflineOrderFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  const [studentMode, setStudentMode] = useState<"existing" | "new">("existing");
  const [userId, setUserId] = useState("");
  const [studentFilter, setStudentFilter] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newFirstName, setNewFirstName] = useState("");
  const [newLastName, setNewLastName] = useState("");

  const [itemKind, setItemKind] = useState<"course" | "bundle">("course");
  const [courseId, setCourseId] = useState("");
  const [groupId, setGroupId] = useState("");
  const [currency, setCurrency] = useState("thb");
  const [amountMajor, setAmountMajor] = useState("");
  const [paymentChannel, setPaymentChannel] = useState<OfflinePaymentChannel>("cash");
  const [paymentReference, setPaymentReference] = useState("");

  const filteredStudents = useMemo(() => {
    const q = studentFilter.trim().toLowerCase();
    if (!q) return students.slice(0, 80);
    return students
      .filter(
        (s) =>
          s.label.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q)
      )
      .slice(0, 80);
  }, [students, studentFilter]);

  function loadSuggestedPrice(kind: "course" | "bundle", id: string) {
    if (!id) return;
    startTransition(async () => {
      setHint(null);
      const result = await suggestOfflinePriceAction({
        itemKind: kind,
        courseId: kind === "course" ? id : null,
        groupId: kind === "bundle" ? id : null,
      });
      if (!result.success) {
        setHint(result.error);
        return;
      }
      setCurrency(result.currency);
      setAmountMajor(String(result.amountMajor));
      setHint(`Prefill from Stripe: ${result.formatted}`);
    });
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await createOfflineOrderAction({
        studentMode,
        userId: studentMode === "existing" ? userId : null,
        newStudentEmail: studentMode === "new" ? newEmail : null,
        newStudentFirstName: studentMode === "new" ? newFirstName || null : null,
        newStudentLastName: studentMode === "new" ? newLastName || null : null,
        itemKind,
        courseId: itemKind === "course" ? courseId : null,
        groupId: itemKind === "bundle" ? groupId : null,
        currency,
        amountMajor: Number(amountMajor),
        paymentChannel,
        paymentReference: paymentReference.trim() || null,
      });
      if (!result.success) {
        setError(result.error);
        return;
      }
      router.push(`/admin/orders/${result.orderId}`);
      router.refresh();
    });
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-5 rounded-sm border border-[var(--border)] bg-white p-5"
    >
      <div>
        <h2 className="text-base font-semibold text-slate-900">Record offline payment</h2>
        <p className="mt-1 text-sm text-slate-500">
          Pick an existing student or create a new one, then record payment and grant access in one
          step. New students get an invite email to set their password.
        </p>
      </div>

      <fieldset className="space-y-3">
        <legend className="text-sm font-semibold text-slate-900">Student</legend>
        <div className="flex flex-wrap gap-4 text-sm">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="student-mode"
              checked={studentMode === "existing"}
              onChange={() => setStudentMode("existing")}
              className="accent-[var(--brand-primary)]"
            />
            Existing student
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="student-mode"
              checked={studentMode === "new"}
              onChange={() => setStudentMode("new")}
              className="accent-[var(--brand-primary)]"
            />
            New student
          </label>
        </div>

        {studentMode === "existing" ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="student-filter">Find student</Label>
              <Input
                id="student-filter"
                value={studentFilter}
                onChange={(e) => setStudentFilter(e.target.value)}
                placeholder="Search name or email"
              />
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="user-id">Student</Label>
              <Select
                id="user-id"
                required={studentMode === "existing"}
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
              >
                <option value="">Select student…</option>
                {filteredStudents.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="new-email">Email</Label>
              <Input
                id="new-email"
                type="email"
                required={studentMode === "new"}
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                placeholder="learner@example.com"
              />
            </div>
            <div>
              <Label htmlFor="new-first-name">First name (optional)</Label>
              <Input
                id="new-first-name"
                value={newFirstName}
                onChange={(e) => setNewFirstName(e.target.value)}
                maxLength={100}
              />
            </div>
            <div>
              <Label htmlFor="new-last-name">Last name (optional)</Label>
              <Input
                id="new-last-name"
                value={newLastName}
                onChange={(e) => setNewLastName(e.target.value)}
                maxLength={100}
              />
            </div>
          </div>
        )}
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="item-kind">Item type</Label>
          <Select
            id="item-kind"
            value={itemKind}
            onChange={(e) => {
              const next = e.target.value as "course" | "bundle";
              setItemKind(next);
              setHint(null);
            }}
          >
            <option value="course">Course</option>
            <option value="bundle">Bundle</option>
          </Select>
        </div>

        {itemKind === "course" ? (
          <div>
            <Label htmlFor="course-id">Course</Label>
            <Select
              id="course-id"
              required
              value={courseId}
              onChange={(e) => {
                const id = e.target.value;
                setCourseId(id);
                loadSuggestedPrice("course", id);
              }}
            >
              <option value="">Select course…</option>
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </Select>
          </div>
        ) : (
          <div>
            <Label htmlFor="group-id">Bundle</Label>
            <Select
              id="group-id"
              required
              value={groupId}
              onChange={(e) => {
                const id = e.target.value;
                setGroupId(id);
                loadSuggestedPrice("bundle", id);
              }}
            >
              <option value="">Select bundle…</option>
              {bundles.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </Select>
          </div>
        )}

        <div>
          <Label htmlFor="payment-channel">Payment method</Label>
          <Select
            id="payment-channel"
            value={paymentChannel}
            onChange={(e) => setPaymentChannel(e.target.value as OfflinePaymentChannel)}
          >
            {OFFLINE_PAYMENT_CHANNELS.map((channel) => (
              <option key={channel} value={channel}>
                {CHANNEL_LABELS[channel]}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="payment-reference">Reference (optional)</Label>
          <Input
            id="payment-reference"
            value={paymentReference}
            onChange={(e) => setPaymentReference(e.target.value)}
            placeholder="Receipt no., slip id…"
            maxLength={200}
          />
        </div>

        <div>
          <Label htmlFor="currency">Currency</Label>
          <Input
            id="currency"
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toLowerCase())}
            placeholder="thb"
            required
            maxLength={3}
          />
        </div>

        <div>
          <Label htmlFor="amount-major">Amount paid</Label>
          <Input
            id="amount-major"
            type="number"
            min="0"
            step="0.01"
            required
            value={amountMajor}
            onChange={(e) => setAmountMajor(e.target.value)}
            placeholder="1500.00"
          />
        </div>
      </div>

      {hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
      {error ? (
        <p className="text-sm text-rose-600" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={isPending}>
          {isPending
            ? "Saving…"
            : studentMode === "new"
              ? "Create student, record payment & enroll"
              : "Record payment & enroll"}
        </Button>
        <Button
          type="button"
          variant="outline"
          disabled={isPending}
          onClick={() => router.push("/admin/orders")}
        >
          Cancel
        </Button>
      </div>
    </form>
  );
}
