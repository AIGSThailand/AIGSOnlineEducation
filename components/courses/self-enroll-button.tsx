"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { selfEnrollInCourseAction } from "@/features/enrollments/self-enroll";
import { Button } from "@/components/ui/button";

interface SelfEnrollButtonProps {
  courseId: string;
  label?: string;
  className?: string;
}

export function SelfEnrollButton({
  courseId,
  label = "Start learning",
  className,
}: SelfEnrollButtonProps) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  return (
    <div className="space-y-2">
      {error ? (
        <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-800" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        type="button"
        size="lg"
        className={className ?? "w-full rounded-sm font-bold shadow-none"}
        isLoading={pending}
        onClick={() => {
          setError(null);
          startTransition(async () => {
            const result = await selfEnrollInCourseAction(courseId);
            if (!result.success) {
              setError(result.error);
              return;
            }
            router.push(result.data?.redirectUrl || `/courses/${courseId}`);
            router.refresh();
          });
        }}
      >
        {label}
      </Button>
    </div>
  );
}
