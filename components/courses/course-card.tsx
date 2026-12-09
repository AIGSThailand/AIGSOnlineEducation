"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { BookOpen, User } from "lucide-react";
import { wordpressContentToPlainText } from "@/lib/utils/wordpress-content";
import type { CourseWithInstructors } from "@/types/lms.types";
import type { Database } from "@/types/database.types";

type CourseCardData = CourseWithInstructors | Database["public"]["Tables"]["courses"]["Row"];

interface CourseCardProps {
  course: CourseCardData;
  isEnrolled?: boolean;
  /** When set (enrolled learners), CTA opens the resume step instead of the overview. */
  continueHref?: string;
  continueLabel?: string;
  progressPercent?: number;
  /** Overrides the default Enrolled badge for expired/completed enrollments. */
  enrollmentBadge?: "active" | "expired" | "completed";
}

export function CourseCard({
  course,
  isEnrolled,
  continueHref,
  continueLabel,
  progressPercent,
  enrollmentBadge = "active",
}: CourseCardProps) {
  const t = useTranslations("Student");
  const href = continueHref || `/courses/${course.id}`;
  const label = isEnrolled
    ? continueLabel || t("continueLearning")
    : t("viewCourse");
  const badgeLabel =
    enrollmentBadge === "expired"
      ? t("expired")
      : enrollmentBadge === "completed"
        ? t("completed")
        : t("enrolled");

  return (
    <Card className="flex flex-col overflow-hidden rounded-xl border-[var(--border)] bg-white p-0 transition-shadow hover:shadow-lg">
      {course.thumbnail_url ? (
        <div className="aspect-video w-full overflow-hidden bg-slate-100">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={course.thumbnail_url}
            alt={course.title}
            className="h-full w-full object-cover transition-transform hover:scale-105"
          />
        </div>
      ) : (
        <div className="flex aspect-video w-full items-center justify-center bg-brand-50 text-brand-600">
          <BookOpen className="h-10 w-10" />
        </div>
      )}

      <div className="flex flex-1 flex-col p-5">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-brand-700">
            AIGS · Online course
          </span>
          {isEnrolled && (
            <Badge variant={enrollmentBadge === "expired" ? "warning" : "default"}>
              {badgeLabel}
            </Badge>
          )}
        </div>

        <h4 className="mb-2 line-clamp-2 text-lg font-semibold text-slate-900 dark:text-slate-100">
          {course.title}
        </h4>

        <p className="mb-4 line-clamp-2 flex-1 text-sm text-slate-600 dark:text-slate-400">
          {wordpressContentToPlainText(course.description) || "No description provided."}
        </p>

        {"instructors" in course && course.instructors && course.instructors.length > 0 && (
          <div className="mb-4 flex items-center text-xs text-slate-500">
            <User className="mr-1 h-3.5 w-3.5 text-slate-400" />
            <span>
              {course.instructors
                .map((inst) => `${inst.first_name || ""} ${inst.last_name || ""}`.trim())
                .filter(Boolean)
                .join(", ") || "Instructor"}
            </span>
          </div>
        )}

        {isEnrolled && typeof progressPercent === "number" ? (
          <div className="mb-3">
            <div className="mb-1 flex items-center justify-between text-xs text-slate-500">
              <span>Progress</span>
              <span className="font-medium text-slate-700">{progressPercent}%</span>
            </div>
            <progress
              aria-label={`${course.title} completion`}
              value={progressPercent}
              max={100}
              className="h-1.5 w-full accent-brand-600"
            />
          </div>
        ) : null}

        <div className="mt-auto border-t border-slate-100 pt-3 dark:border-slate-800">
          <Link
            href={href}
            className="inline-flex w-full items-center justify-center rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-700"
          >
            {label}
          </Link>
        </div>
      </div>
    </Card>
  );
}
