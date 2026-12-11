import { ArrowRight, BookOpen } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { PublicLinkButton } from "@/components/public/public-button";
import type { CourseResumeCta } from "@/features/player/resume";

export async function ResumeLearning({
  courseTitle,
  resume,
}: {
  courseTitle: string;
  resume: CourseResumeCta;
}) {
  const t = await getTranslations("Student");
  const progress = await getTranslations("Player");
  const action = t(
    resume.finished ? "reviewCourse" : resume.completed ? "continueLearning" : "startLearning"
  );
  return (
    <section
      aria-labelledby="resume-title"
      className="overflow-hidden rounded-sm border border-brand-100 bg-white shadow-none"
    >
      <div className="grid md:grid-cols-[1fr_16rem]">
        <div className="p-6 sm:p-8">
          <h2 id="resume-title" className="text-xl font-semibold text-[var(--text-primary)]">
            {courseTitle}
          </h2>
          {resume.nextTitle ? (
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{resume.nextTitle}</p>
          ) : null}
          <PublicLinkButton href={resume.href} className="mt-4">
            {action}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </PublicLinkButton>
        </div>
        <div className="flex flex-col justify-center border-t border-brand-100 bg-brand-50 p-6 sm:p-8 md:border-l md:border-t-0">
          <BookOpen className="mb-3 h-6 w-6 text-brand-600" strokeWidth={1.5} aria-hidden />
          <p className="text-lg font-semibold text-brand-900">
            {progress("percentComplete", { percent: resume.percent })}
          </p>
          <progress
            aria-label={progress("courseProgress")}
            value={resume.percent}
            max={100}
            className="mt-3 h-2 w-full accent-brand-600"
          />
          <p className="mt-3 text-xs text-slate-600">
            {progress("stepsCount", { completed: resume.completed, total: resume.total })}
          </p>
        </div>
      </div>
    </section>
  );
}
