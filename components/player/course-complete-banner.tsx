import Link from "next/link";
import { Award, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CourseCompleteBannerProps {
  courseTitle: string;
  courseId: string;
}

/** Shown in the lesson player when every curriculum step is complete. */
export function CourseCompleteBanner({ courseTitle, courseId }: CourseCompleteBannerProps) {
  return (
    <div
      className="rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-4 sm:px-5"
      role="status"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-1">
          <p className="flex items-center gap-2 text-sm font-semibold text-emerald-950">
            <PartyPopper className="h-4 w-4 shrink-0" aria-hidden />
            Course complete
          </p>
          <p className="text-sm text-emerald-900">
            You finished every step in <span className="font-medium">{courseTitle}</span>. Review
            lessons anytime, or check for a certificate.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/student/certificates">
            <Button size="sm">
              <Award className="mr-1.5 h-3.5 w-3.5" aria-hidden />
              View certificates
            </Button>
          </Link>
          <Link href={`/courses/${courseId}`}>
            <Button size="sm" variant="outline">
              Course overview
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
