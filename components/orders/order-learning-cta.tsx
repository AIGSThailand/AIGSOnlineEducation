import Link from "next/link";
import { BookOpen, Layers } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { OrderStatus } from "@/features/orders/types";

interface OrderLearningCtaProps {
  status: OrderStatus;
  courseId: string | null;
  groupId: string | null;
  courseTitle?: string | null;
  groupName?: string | null;
  size?: "sm" | "md" | "lg";
  /** When true, render a short paid-success banner above the buttons. */
  showPaidBanner?: boolean;
  /** Prefer resume/player deep link after purchase. */
  learnHref?: string | null;
  learnLabel?: string | null;
}

/** Primary post-purchase learning actions for paid orders. */
export function OrderLearningCta({
  status,
  courseId,
  groupId,
  courseTitle,
  groupName,
  size = "sm",
  showPaidBanner = false,
  learnHref = null,
  learnLabel = null,
}: OrderLearningCtaProps) {
  if (status !== "paid") return null;
  if (!courseId && !groupId) return null;

  const courseHref = learnHref || (courseId ? `/courses/${courseId}` : null);
  const courseLabel = learnLabel || "Start learning";

  return (
    <div className="space-y-3">
      {showPaidBanner ? (
        <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
          Payment received
          {courseTitle || groupName
            ? ` for ${courseTitle || groupName}`
            : ""}
          . You can start learning now.
        </div>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        {courseHref ? (
          <Link href={courseHref}>
            <Button type="button" size={size}>
              <BookOpen className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              {courseLabel}
            </Button>
          </Link>
        ) : null}
        {groupId ? (
          <Link href={`/bundles/${groupId}`}>
            <Button type="button" size={size} variant={courseId ? "outline" : "primary"}>
              <Layers className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              {courseId ? "View bundle" : "Open bundle"}
            </Button>
          </Link>
        ) : null}
      </div>
    </div>
  );
}
