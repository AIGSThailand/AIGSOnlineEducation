"use client";

import { useEffect, useState } from "react";
import {
  FileText,
  FolderOpen,
  MessageCircleQuestion,
  MessageSquare,
  StickyNote,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import {
  LessonResourcesList,
  type LessonResourceItem,
} from "@/components/courses/lesson-resources-list";
import { LessonTutorPanel } from "@/components/player/lesson-tutor-panel";
import { LessonNotes } from "@/components/player/lesson-notes";
import { LessonTools } from "@/components/player/lesson-tools";

export type LessonSidePanelTab = "transcript" | "files" | "notes" | "qa" | "ask";

type ToolTab = {
  id: LessonSidePanelTab;
  label: string;
  icon: typeof FileText;
};

export type LessonNotesTarget = { courseId: string; lessonId: string };
export type LessonQaTarget = { courseId: string; lessonId: string; title: string };

function hasTranscript(transcript?: string | null): boolean {
  return Boolean(transcript?.trim());
}

function hasFiles(resources?: LessonResourceItem[]): boolean {
  return Boolean(resources && resources.length > 0);
}

/** Returns true when at least one side panel has content. */
export function lessonSidePanelsAvailable(
  transcript?: string | null,
  resources?: LessonResourceItem[],
  tutorEnabled = false,
  notesEnabled = false,
  qaEnabled = false
): boolean {
  return (
    hasTranscript(transcript) ||
    hasFiles(resources) ||
    tutorEnabled ||
    notesEnabled ||
    qaEnabled
  );
}

/** Prefer learning aids first; conversational tools after. */
export function defaultLessonToolTab(args: {
  transcript?: string | null;
  resources?: LessonResourceItem[];
  notes?: LessonNotesTarget | null;
  qa?: LessonQaTarget | null;
  tutor?: LessonNotesTarget | null;
}): LessonSidePanelTab | null {
  if (hasTranscript(args.transcript)) return "transcript";
  if (hasFiles(args.resources)) return "files";
  if (args.notes) return "notes";
  if (args.qa) return "qa";
  if (args.tutor?.courseId && args.tutor?.lessonId) return "ask";
  return null;
}

export function getLessonToolTabs(args: {
  transcript?: string | null;
  resources?: LessonResourceItem[];
  notes?: LessonNotesTarget | null;
  qa?: LessonQaTarget | null;
  tutor?: LessonNotesTarget | null;
}): ToolTab[] {
  const tabs: ToolTab[] = [];
  if (hasTranscript(args.transcript)) {
    tabs.push({ id: "transcript", label: "Transcript", icon: FileText });
  }
  if (hasFiles(args.resources)) {
    tabs.push({ id: "files", label: "Resources", icon: FolderOpen });
  }
  if (args.notes) {
    tabs.push({ id: "notes", label: "Notes", icon: StickyNote });
  }
  if (args.qa) {
    tabs.push({ id: "qa", label: "Q&A", icon: MessageSquare });
  }
  if (args.tutor?.courseId && args.tutor?.lessonId) {
    tabs.push({ id: "ask", label: "Ask", icon: MessageCircleQuestion });
  }
  return tabs;
}

function LessonToolBody({
  active,
  transcript,
  resources,
  tutor,
  notes,
  qa,
}: {
  active: LessonSidePanelTab;
  transcript?: string | null;
  resources: LessonResourceItem[];
  tutor?: LessonNotesTarget | null;
  notes?: LessonNotesTarget | null;
  qa?: LessonQaTarget | null;
}) {
  if (active === "ask" && tutor?.courseId && tutor?.lessonId) {
    return <LessonTutorPanel courseId={tutor.courseId} lessonId={tutor.lessonId} />;
  }
  if (active === "transcript" && hasTranscript(transcript)) {
    return (
      <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
        {transcript!.trim()}
      </div>
    );
  }
  if (active === "files" && hasFiles(resources)) {
    return (
      <LessonResourcesList resources={resources} className="border-0 bg-transparent p-0" />
    );
  }
  if (active === "notes" && notes) {
    return (
      <LessonNotes courseId={notes.courseId} lessonId={notes.lessonId} compact />
    );
  }
  if (active === "qa" && qa) {
    return (
      <LessonTools
        courseId={qa.courseId}
        lessonId={qa.lessonId}
        title={qa.title}
        compact
      />
    );
  }
  return (
    <p className="text-sm text-[var(--text-secondary)]">Nothing to show for this tool yet.</p>
  );
}

interface LessonSidePanelsProps {
  transcript?: string | null;
  resources?: LessonResourceItem[];
  tutor?: LessonNotesTarget | null;
  notes?: LessonNotesTarget | null;
  qa?: LessonQaTarget | null;
  className?: string;
  defaultTab?: LessonSidePanelTab;
  activeTab?: LessonSidePanelTab;
  onActiveTabChange?: (tab: LessonSidePanelTab) => void;
}

/** Expanded tools panel body (used in mobile sheet). */
export function LessonSidePanels({
  transcript,
  resources = [],
  tutor = null,
  notes = null,
  qa = null,
  className,
  defaultTab,
  activeTab,
  onActiveTabChange,
}: LessonSidePanelsProps) {
  const tabs = getLessonToolTabs({ transcript, resources, notes, qa, tutor });
  const fallback =
    defaultTab && tabs.some((t) => t.id === defaultTab)
      ? defaultTab
      : defaultLessonToolTab({ transcript, resources, notes, qa, tutor }) || tabs[0]?.id;

  const [internalTab, setInternalTab] = useState<LessonSidePanelTab | null>(fallback ?? null);
  const active = activeTab ?? internalTab ?? fallback;

  if (tabs.length === 0 || !active) return null;

  function selectTab(id: LessonSidePanelTab) {
    onActiveTabChange?.(id);
    if (activeTab === undefined) setInternalTab(id);
  }

  return (
    <aside
      className={cn(
        "flex min-h-0 flex-col rounded-sm border border-[var(--border)] bg-[var(--surface)]",
        className
      )}
      aria-label="Lesson tools"
    >
      {tabs.length > 1 ? (
        <div
          className="flex shrink-0 flex-wrap gap-1 border-b border-[var(--border)] p-2"
          role="tablist"
          aria-label="Lesson side panels"
        >
          {tabs.map(({ id, label, icon: Icon }) => {
            const selected = active === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                id={`lesson-panel-tab-${id}`}
                onClick={() => selectTab(id)}
                className={cn(
                  "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-sm px-2 text-sm font-bold transition-colors",
                  selected
                    ? "bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
                    : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="shrink-0 border-b border-[var(--border)] px-4 py-3">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
            {tabs[0]?.label}
          </p>
        </div>
      )}

      <div
        role="tabpanel"
        aria-labelledby={tabs.length > 1 ? `lesson-panel-tab-${active}` : undefined}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4"
      >
        <LessonToolBody
          active={active}
          transcript={transcript}
          resources={resources}
          tutor={tutor}
          notes={notes}
          qa={qa}
        />
      </div>
    </aside>
  );
}

interface LessonToolsRailProps {
  transcript?: string | null;
  resources?: LessonResourceItem[];
  tutor?: LessonNotesTarget | null;
  notes?: LessonNotesTarget | null;
  qa?: LessonQaTarget | null;
  resetKey?: string;
  className?: string;
}

/**
 * Desktop right tools: thin icon rail; panel expands only when a tool is selected.
 * Collapsed by default so learning stays first.
 */
export function LessonToolsRail({
  transcript,
  resources = [],
  tutor = null,
  notes = null,
  qa = null,
  resetKey,
  className,
}: LessonToolsRailProps) {
  const tabs = getLessonToolTabs({ transcript, resources, notes, qa, tutor });
  const [openTab, setOpenTab] = useState<LessonSidePanelTab | null>(null);

  useEffect(() => {
    setOpenTab(null);
  }, [resetKey]);

  if (tabs.length === 0) return null;

  function toggleTab(id: LessonSidePanelTab) {
    setOpenTab((current) => (current === id ? null : id));
  }

  return (
    <div
      className={cn("flex h-full min-h-0 shrink-0 border-l border-[var(--border)] bg-white", className)}
      aria-label="Lesson tools"
    >
      {openTab ? (
        <div className="flex w-[20rem] min-w-0 flex-col 2xl:w-[22rem]">
          <div className="flex shrink-0 items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-2.5">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-secondary)]">
              {tabs.find((t) => t.id === openTab)?.label || "Tools"}
            </p>
            <button
              type="button"
              onClick={() => setOpenTab(null)}
              className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-sm text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
              aria-label="Close tools panel"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4">
            <LessonToolBody
              active={openTab}
              transcript={transcript}
              resources={resources}
              tutor={tutor}
              notes={notes}
              qa={qa}
            />
          </div>
        </div>
      ) : null}

      <div className="flex w-14 shrink-0 flex-col items-center gap-1 overflow-y-auto bg-[var(--surface)] py-2">
        {tabs.map(({ id, label, icon: Icon }) => {
          const selected = openTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => toggleTab(id)}
              title={label}
              aria-label={label}
              aria-pressed={selected}
              className={cn(
                "flex w-12 flex-col items-center gap-0.5 rounded-sm px-0.5 py-2 text-[9px] font-bold uppercase leading-tight tracking-wide transition-colors",
                selected
                  ? "bg-[var(--brand-primary-muted)] text-[var(--brand-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--surface-muted)] hover:text-[var(--text-primary)]"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden />
              <span className="w-full text-center break-words">{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
