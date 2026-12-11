import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { getCurrentUser, requireAuth, canAccessCourse } from "@/lib/auth/permissions";
import { canManageCourse } from "@/features/courses/permissions";
import { getCoursePlayerData } from "@/features/player/queries";
import {
  adjacentSteps,
  findStepByContent,
  lockedStepKeys,
} from "@/features/player/build-player";
import { CoursePlayer } from "@/components/player/course-player";
import { QuizPlayer } from "@/components/player/quiz-player";
import { getQuizForPlay } from "@/features/quizzes/player-actions";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface QuizPageProps {
  params: {
    courseId: string;
    quizId: string;
  };
  searchParams?: {
    step?: string;
    from?: string;
  };
}

export default async function CourseQuizPage({ params, searchParams }: QuizPageProps) {
  const { courseId, quizId } = params;
  const mobileUser = searchParams?.from === "app" ? await getCurrentUser() : null;
  if (searchParams?.from === "app" && !mobileUser) {
    const destination = `/courses/${courseId}/quizzes/${quizId}` +
      (searchParams.step ? `?step=${encodeURIComponent(searchParams.step)}` : "");
    redirect({ href: `/login?redirect=${encodeURIComponent(destination)}`, locale: await getLocale() });
  }
  const user = mobileUser ?? await requireAuth();

  const hasAccess = await canAccessCourse(courseId);
  if (!hasAccess) {
    return (
      <div className="mx-auto max-w-md py-20 text-center">
        <Card className="space-y-4 p-8">
          <h2 className="text-xl font-bold text-slate-900">Access Restricted</h2>
          <p className="text-sm text-slate-600">
            You must be enrolled in this course with an active subscription to access its quizzes.
          </p>
          <Link href={`/courses/${courseId}`}>
            <Button variant="outline">Back to course</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const player = await getCoursePlayerData(courseId, user.id);
  if (!player) notFound();

  const current = searchParams?.step
    ? player.flatSteps.find((s) => s.stepId === searchParams.step && s.kind === "quiz")
    : findStepByContent(player.flatSteps, "quiz", quizId);
  if (!current || current.contentId !== quizId) notFound();

  const bypass = await canManageCourse(courseId);
  const completedKeys = new Set(player.completedKeys);
  // Treat a just-passed quiz as complete for next-step unlock messaging after submit.
  completedKeys.add(current.key);
  const lockedKeys = lockedStepKeys(
    player.flatSteps,
    new Set(player.completedKeys),
    player.progressionType === "linear",
    bypass
  );
  const lockedAfterPass = lockedStepKeys(
    player.flatSteps,
    completedKeys,
    player.progressionType === "linear",
    bypass
  );
  const isLocked = lockedKeys.has(current.key);
  const { next } = adjacentSteps(player.flatSteps, current.key);

  const quizResult = isLocked ? null : await getQuizForPlay(courseId, quizId);

  return (
    <CoursePlayer
      player={player}
      current={current}
      lockedKeys={Array.from(lockedKeys)}
      canToggleComplete={!isLocked}
    >
      {isLocked ? (
        <div className="space-y-3 rounded-md border border-slate-200 bg-slate-50 px-4 py-6 text-sm text-slate-600">
          <p>Complete the previous steps to unlock this quiz.</p>
          <Link href={`/courses/${courseId}`} className="font-medium text-brand-700 underline">
            Back to course overview
          </Link>
        </div>
      ) : !quizResult?.success || !quizResult.data ? (
        <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {quizResult && !quizResult.success
            ? quizResult.error
            : "Unable to load this quiz."}
        </p>
      ) : (
        <QuizPlayer
          courseId={courseId}
          quizId={quizId}
          stepId={current.stepId}
          initial={quizResult.data}
          nextHref={next?.href ?? null}
          nextTitle={next?.title ?? null}
          nextLocked={next ? lockedAfterPass.has(next.key) : false}
        />
      )}
    </CoursePlayer>
  );
}
