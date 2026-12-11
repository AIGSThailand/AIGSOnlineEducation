"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { ArrowLeft, List, PanelRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogCloseButton } from "@/components/ui/dialog";
import { PlayerSidebar } from "./player-sidebar";
import { PlayerNav } from "./player-nav";
import { PlayerCompleteButton } from "./player-complete-button";
import { CourseCompleteBanner } from "./course-complete-banner";
import { LessonMediaProvider } from "./lesson-media-context";
import { LessonFeedback } from "./lesson-feedback";
import {
  LessonSidePanels,
  defaultLessonToolTab,
  lessonSidePanelsAvailable,
  type LessonNotesTarget,
  type LessonQaTarget,
} from "./lesson-side-panels";
import { adjacentSteps } from "@/features/player/build-player";
import type { CoursePlayerData, PlayerStep } from "@/features/player/types";
import type { LessonResourceItem } from "@/components/courses/lesson-resources-list";

interface CoursePlayerProps {
  player: CoursePlayerData;
  current: PlayerStep;
  lockedKeys: string[];
  canToggleComplete: boolean;
  previewMode?: boolean;
  transcript?: string | null;
  resources?: LessonResourceItem[];
  tutor?: LessonNotesTarget | null;
  notes?: LessonNotesTarget | null;
  qa?: LessonQaTarget | null;
  children: ReactNode;
}

export function CoursePlayer({
  player,
  current,
  lockedKeys,
  canToggleComplete,
  previewMode = false,
  transcript,
  resources,
  tutor = null,
  notes = null,
  qa = null,
  children,
}: CoursePlayerProps) {
  const t = useTranslations("Player");
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [wideLayout, setWideLayout] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const query = window.matchMedia("(min-width: 1024px)");
    const updateLayout = () => {
      setWideLayout(query.matches);
      setOutlineOpen(false);
      setToolsOpen(false);
    };
    updateLayout();
    query.addEventListener("change", updateLayout);
    return () => query.removeEventListener("change", updateLayout);
  }, []);

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
    setOutlineOpen(false);
    setToolsOpen(false);
  }, [current.key]);

  const completedSet = new Set(player.completedKeys);
  const lockedSet = new Set(lockedKeys);
  const { prev, next } = adjacentSteps(player.flatSteps, current.key);
  const total = player.flatSteps.length;
  const position = player.flatSteps.findIndex((step) => step.key === current.key) + 1;
  const completedCount = player.flatSteps.filter((step) => completedSet.has(step.key)).length;
  const percent = total === 0 ? 0 : Math.round((completedCount / total) * 100);
  const isCompleted = completedSet.has(current.key);
  const courseFinished = total > 0 && completedCount === total;
  const nextLocked = next ? lockedSet.has(next.key) : false;
  const showTools = lessonSidePanelsAvailable(
    transcript,
    resources,
    Boolean(tutor),
    Boolean(notes),
    Boolean(qa)
  );
  const outline = (
    <PlayerSidebar
      courseId={player.courseId}
      courseTitle={player.courseTitle}
      sections={player.sections}
      currentKey={current.key}
      completedKeys={completedSet}
      lockedKeys={lockedSet}
      onNavigate={() => setOutlineOpen(false)}
    />
  );
  const tools = showTools ? (
    <div key={current.key} className="flex h-full min-h-0 flex-col">
      <div className="min-h-0 flex-1 overflow-hidden">
        <LessonSidePanels
          transcript={transcript}
          resources={resources}
          tutor={tutor}
          notes={notes}
          qa={qa}
          defaultTab={
            defaultLessonToolTab({ transcript, resources, notes, qa, tutor }) || undefined
          }
          className="h-full rounded-none border-0"
        />
      </div>
      {!previewMode && current.kind === "lesson" && canToggleComplete ? (
        <LessonFeedback courseId={player.courseId} lessonId={current.contentId} />
      ) : null}
    </div>
  ) : null;

  return (
    <LessonMediaProvider>
      <div className="public-site fixed inset-0 z-50 flex flex-col bg-[var(--surface)] text-[var(--text-primary)]">
        <header className="shrink-0 border-b border-[var(--border)] bg-[var(--surface)] lg:hidden">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-2 px-4 py-3 sm:px-6">
            {!wideLayout ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setOutlineOpen(true)}
                aria-haspopup="dialog"
              >
                <List className="mr-2 h-4 w-4" aria-hidden />
                {t("outline")}
              </Button>
            ) : null}
            {!wideLayout && showTools ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setToolsOpen(true)}
                aria-haspopup="dialog"
              >
                <PanelRight className="mr-2 h-4 w-4" aria-hidden />
                {t("lessonTools")}
              </Button>
            ) : null}
            {previewMode ? (
              <Link
                href={`/courses/${player.courseId}`}
                className="ml-auto text-sm font-semibold underline"
              >
                {t("enrollForFull")}
              </Link>
            ) : (
              <Link
                href="/student/courses"
                className="ml-auto inline-flex min-h-11 items-center gap-2 px-2 text-sm font-semibold"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden />
                <span className="hidden sm:inline">{t("myLearning")}</span>
                <span className="sm:hidden">{t("exit")}</span>
              </Link>
            )}
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          {wideLayout ? (
            <aside
              aria-label={t("outline")}
              className="hidden w-56 shrink-0 overflow-hidden lg:block xl:w-64 2xl:w-72"
            >
              {outline}
            </aside>
          ) : null}
          <div
            ref={contentRef}
            className="min-w-0 flex-1 overflow-y-auto overscroll-contain bg-[var(--surface-muted)]"
          >
            <div className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
              <div>
                <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[var(--text-secondary)]">
                  <Link
                    href={`/courses/${player.courseId}`}
                    className="font-semibold hover:underline"
                  >
                    {player.courseTitle}
                  </Link>
                  <span>
                    {previewMode ? t("freePreview") : t("stepPosition", { position, total })}
                  </span>
                </div>
                <h1 className="font-display text-2xl font-bold sm:text-4xl">{current.title}</h1>
                {!previewMode ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3 text-sm text-[var(--text-secondary)]">
                    <progress
                      className="h-2 w-24 accent-brand-700"
                      max={100}
                      value={percent}
                      aria-label={t("courseProgress")}
                    />
                    <span>{t("percentComplete", { percent })}</span>
                  </div>
                ) : null}
              </div>

              {courseFinished && !previewMode ? (
                <CourseCompleteBanner courseId={player.courseId} courseTitle={player.courseTitle} />
              ) : null}

              <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6">
                {children}
              </div>

              <footer className="space-y-4 border-t border-[var(--border)] pt-5">
                {canToggleComplete && !previewMode ? (
                  <PlayerCompleteButton
                    className="items-stretch sm:items-end"
                    courseId={player.courseId}
                    current={current}
                    completed={isCompleted}
                  />
                ) : null}
                <PlayerNav
                  prev={prev && !lockedSet.has(prev.key) ? prev : null}
                  next={next}
                  nextLocked={nextLocked}
                  emphasizeNext={isCompleted || !canToggleComplete}
                />
              </footer>
            </div>
          </div>
          {wideLayout && showTools ? (
            <aside
              aria-label={t("lessonTools")}
              className="hidden w-64 shrink-0 overflow-hidden border-l border-[var(--border)] lg:block xl:w-80 2xl:w-96"
            >
              {tools}
            </aside>
          ) : null}
        </div>

        {!wideLayout ? (
          <Dialog
            open={outlineOpen}
            onOpenChange={setOutlineOpen}
            title={t("outline")}
            footer={
              <DialogCloseButton onClick={() => setOutlineOpen(false)}>
                {t("closeSyllabus")}
              </DialogCloseButton>
            }
          >
            <div className="h-[min(50dvh,32rem)]">{outline}</div>
          </Dialog>
        ) : null}

        {!wideLayout && showTools ? (
          <Dialog
            open={toolsOpen}
            onOpenChange={setToolsOpen}
            title={t("lessonTools")}
            footer={
              <DialogCloseButton onClick={() => setToolsOpen(false)}>
                {t("closeTools")}
              </DialogCloseButton>
            }
          >
            <div className="h-[min(50dvh,32rem)]">{tools}</div>
          </Dialog>
        ) : null}
      </div>
    </LessonMediaProvider>
  );
}
