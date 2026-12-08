"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowLeft, List, PanelRight, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PlayerSidebar } from "./player-sidebar";
import { PlayerNav } from "./player-nav";
import { PlayerCompleteButton } from "./player-complete-button";
import { CourseCompleteBanner } from "./course-complete-banner";
import { LessonMediaProvider } from "./lesson-media-context";
import {
  LessonSidePanels,
  LessonToolsRail,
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
  /** Optional right-rail / mobile panel data (lessons only). */
  transcript?: string | null;
  resources?: LessonResourceItem[];
  /** Lesson tutor Ask tab (enrolled/staff only; omitted in preview). */
  tutor?: LessonNotesTarget | null;
  /** Private notes tool */
  notes?: LessonNotesTarget | null;
  /** Instructor Q&A + bookmark tool */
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    contentRef.current?.scrollTo({ top: 0 });
    setToolsOpen(false);
  }, [current.key]);

  useEffect(() => {
    if (!menuOpen && !toolsOpen) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        setToolsOpen(false);
      }
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [menuOpen, toolsOpen]);

  const completedSet = new Set(player.completedKeys);
  const lockedSet = new Set(lockedKeys);
  const { prev, next } = adjacentSteps(player.flatSteps, current.key);
  const completedCount = player.completedKeys.length;
  const total = player.flatSteps.length;
  const percent = total === 0 ? 0 : Math.round((completedCount / total) * 100);
  const isCompleted = completedSet.has(current.key);
  const courseFinished =
    total > 0 && player.flatSteps.every((step) => completedSet.has(step.key));
  const nextLocked = next ? lockedSet.has(next.key) : false;
  const showTools = lessonSidePanelsAvailable(
    transcript,
    resources,
    Boolean(tutor),
    Boolean(notes),
    Boolean(qa)
  );
  const mobileDefaultTab =
    defaultLessonToolTab({ transcript, resources, notes, qa, tutor }) || undefined;

  const closeMenu = () => setMenuOpen(false);

  const sidebar = (
    <PlayerSidebar
      courseId={player.courseId}
      courseTitle={player.courseTitle}
      sections={player.sections}
      currentKey={current.key}
      completedKeys={completedSet}
      lockedKeys={lockedSet}
      onNavigate={closeMenu}
    />
  );

  return (
    <LessonMediaProvider>
    <div className="public-site fixed inset-0 z-50 flex bg-[var(--surface)] text-[var(--text-primary)]">
      <aside className="hidden h-full w-[19rem] shrink-0 overflow-hidden lg:flex">
        {sidebar}
      </aside>

      {menuOpen ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="bg-[var(--brand-dark)]/40 absolute inset-0"
            aria-label={t("closeSyllabus")}
            onClick={closeMenu}
          />
          <div className="relative z-50 h-full w-[19rem] max-w-[88vw] shadow-xl">
            {sidebar}
          </div>
        </div>
      ) : null}

      {toolsOpen && showTools ? (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            className="bg-[var(--brand-dark)]/40 absolute inset-0"
            aria-label={t("closeTools")}
            onClick={() => setToolsOpen(false)}
          />
          <div className="absolute inset-y-0 right-0 z-50 flex w-[min(100%,22rem)] flex-col bg-white shadow-xl">
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--border)] px-3 py-2.5">
              <p className="text-sm font-bold text-[var(--text-primary)]">{t("lessonTools")}</p>
              <button
                type="button"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm border border-[var(--border)]"
                onClick={() => setToolsOpen(false)}
                aria-label={t("closeTools")}
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            </div>
            <div className="min-h-0 flex-1 overflow-hidden">
              <LessonSidePanels
                transcript={transcript}
                resources={resources}
                tutor={tutor}
                notes={notes}
                qa={qa}
                defaultTab={mobileDefaultTab}
                className="h-full rounded-none border-0"
              />
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <header className="shrink-0 border-b border-[var(--border)] bg-white">
          <div className="flex items-center gap-3 px-3 py-2.5 sm:px-5">
            <button
              type="button"
              className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm border border-[var(--border)] lg:hidden"
              onClick={() => {
                setToolsOpen(false);
                setMenuOpen(true);
              }}
              aria-label={t("openSyllabus")}
            >
              <List className="h-5 w-5" aria-hidden />
            </button>

            {previewMode ? (
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-bold text-brand-700">{t("freePreview")}</p>
                <Link href={`/courses/${player.courseId}`} className="underline">
                  {t("enrollForFull")}
                </Link>
              </div>
            ) : (
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                  {t("percentComplete", { percent })}
                  <span className="ml-2 font-medium normal-case tracking-normal">
                    {t("stepsCount", { completed: completedCount, total })}
                  </span>
                </p>
                <div
                  className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[var(--surface-muted)]"
                  role="progressbar"
                  aria-valuenow={percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={t("courseProgress")}
                >
                  <div
                    className="h-full rounded-full bg-[var(--brand-primary)] transition-[width] duration-300"
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            )}

            {!previewMode ? (
              <Link
                href="/student/courses"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-sm border border-[var(--border)] px-3 text-sm font-bold text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
              >
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden />
                <span className="hidden sm:inline">{t("myLearning")}</span>
                <span className="sm:hidden">{t("exit")}</span>
              </Link>
            ) : null}

            {canToggleComplete && !previewMode ? (
              <PlayerCompleteButton
                courseId={player.courseId}
                current={current}
                completed={isCompleted}
              />
            ) : null}

            {showTools ? (
              <button
                type="button"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-sm border border-[var(--border)] px-3 text-sm font-bold text-[var(--text-primary)] lg:hidden"
                onClick={() => {
                  setMenuOpen(false);
                  setToolsOpen(true);
                }}
                aria-label={t("openTools")}
              >
                <PanelRight className="h-5 w-5" aria-hidden />
                <span className="hidden sm:inline">Tools</span>
              </button>
            ) : null}

            {menuOpen ? (
              <button
                type="button"
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-sm border border-[var(--border)] lg:hidden"
                onClick={closeMenu}
                aria-label={t("closeSyllabus")}
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
            ) : null}
          </div>
        </header>

        <div className="flex min-h-0 flex-1 overflow-hidden">
          <div
            ref={contentRef}
            className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain bg-[var(--surface-muted)]"
          >
            <div className="mx-auto w-full max-w-6xl space-y-5 px-4 py-5 sm:px-6 sm:py-6 lg:max-w-none lg:px-8 xl:px-10">
              {courseFinished && !previewMode ? (
                <CourseCompleteBanner
                  courseId={player.courseId}
                  courseTitle={player.courseTitle}
                />
              ) : null}

              <div>
                <div className="mb-2 flex flex-wrap items-center gap-2 text-sm text-[var(--text-secondary)]">
                  <Link
                    href={`/courses/${player.courseId}`}
                    className="hover:text-[var(--brand-primary)]"
                  >
                    {player.courseTitle}
                  </Link>
                  <span aria-hidden="true">/</span>
                  <span className="text-[var(--text-primary)]">{current.title}</span>
                  <Badge
                    variant={isCompleted ? "success" : "default"}
                    className="ml-1 uppercase tracking-wide"
                  >
                    {previewMode
                      ? t("freePreview")
                      : isCompleted
                        ? "Complete"
                        : "In progress"}
                  </Badge>
                </div>
                <h1 className="font-display text-2xl font-bold tracking-tight text-[var(--text-primary)] sm:text-3xl">
                  {current.title}
                </h1>
              </div>

              <div className="rounded-sm border border-[var(--border)] bg-white p-4 shadow-none sm:p-6">
                {children}
              </div>

              <div className="border-t border-[var(--border)] pt-5">
                <PlayerNav
                  prev={prev && !lockedSet.has(prev.key) ? prev : null}
                  next={next}
                  nextLocked={nextLocked}
                />
                <p className="mt-4 text-center">
                  <Link
                    href={`/courses/${player.courseId}`}
                    className="text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--brand-primary)]"
                  >
                    Back to course overview
                  </Link>
                </p>
              </div>
            </div>
          </div>

          {showTools ? (
            <div className="hidden h-full shrink-0 lg:flex">
              <LessonToolsRail
                transcript={transcript}
                resources={resources}
                tutor={tutor}
                notes={notes}
                qa={qa}
                resetKey={current.key}
              />
            </div>
          ) : null}
        </div>
      </div>
    </div>
    </LessonMediaProvider>
  );
}
