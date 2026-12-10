"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Sheet } from "@/components/ui/sheet";
import { BuilderHeader } from "./builder-header";
import { CourseStructure, type SelectedItem } from "./course-structure";
import { ContentEditor } from "./content-editor";
import { CourseSettings } from "./course-settings";
import { PublishDialog } from "./publish-dialog";
import { ArchiveDialog } from "./archive-dialog";
import { DeleteItemDialog } from "./delete-item-dialog";
import { SwitchItemDialog } from "./switch-item-dialog";
import type { EditorFlushHandle } from "./editor-flush";
import { cn } from "@/lib/utils";
import {
  createLessonAction,
  createModuleAction,
  createQuizAction,
  deleteLessonAction,
  deleteModuleAction,
  duplicateLessonAction,
  duplicateQuizAction,
  duplicateSectionAction,
  reorderCurriculumAction,
  reorderLessonAction,
  reorderModuleAction,
  reorderSectionsAction,
} from "@/features/courses/builder/actions";
import { getPublishValidationAction } from "@/features/courses/actions";
import type { PublishIssue } from "@/features/courses/publish-checks";
import type {
  BuilderPortal,
  CourseBuilderData,
  CourseBuilderSelection,
  SaveStatus,
} from "@/features/courses/types";
import { builderSelectionToSearchParams } from "@/features/courses/types";
import { slugifyTitle } from "@/features/courses/builder/ordering";

interface CourseBuilderProps {
  portal: BuilderPortal;
  data: CourseBuilderData;
  isAdmin: boolean;
  initialSelection?: CourseBuilderSelection;
}

const BLOCKING_STATUSES: SaveStatus[] = ["error", "saving", "unsaved"];

function selectionEquals(a: SelectedItem, b: SelectedItem): boolean {
  if (a.type !== b.type) return false;
  if (a.type === "course") return true;
  if (a.id !== (b as { id: string }).id) return false;
  if (a.type === "section") return true;
  return (a.sectionId || "") === ((b as { sectionId?: string }).sectionId || "");
}

function isBlockingStatus(status: SaveStatus): boolean {
  return BLOCKING_STATUSES.includes(status);
}

export function CourseBuilder({
  portal,
  data,
  isAdmin,
  initialSelection = { type: "course" },
}: CourseBuilderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  const [selected, setSelected] = useState<SelectedItem>(initialSelection);
  const [editorSaveStatus, setEditorSaveStatus] = useState<SaveStatus>("idle");
  const [settingsSaveStatus, setSettingsSaveStatus] = useState<SaveStatus>("idle");
  const saveStatus = (["error", "saving", "unsaved", "saved", "idle"] as SaveStatus[])
    .find((status) => status === editorSaveStatus || status === settingsSaveStatus) || "idle";
  const saveBlocked = isBlockingStatus(saveStatus);
  const [navigationNotice, setNavigationNotice] = useState("");
  const [saveSignal, setSaveSignal] = useState(0);
  const [structureOpen, setStructureOpen] = useState(false);
  const [structureCollapsed, setStructureCollapsed] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [pendingSelection, setPendingSelection] = useState<SelectedItem | null>(null);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [switchError, setSwitchError] = useState("");
  const [switchBusy, setSwitchBusy] = useState(false);
  const focusOnItem = selected.type !== "course";
  const [deleteTarget, setDeleteTarget] = useState<
    { kind: "section"; id: string } | { kind: "lesson"; id: string } | null
  >(null);
  const [isReordering, setIsReordering] = useState(false);
  const [publishIssues, setPublishIssues] = useState<PublishIssue[]>([]);

  const editorFlushRef = useRef<EditorFlushHandle | null>(null);
  const settingsFlushRef = useRef<EditorFlushHandle | null>(null);

  const registerEditorFlush = useCallback((handle: EditorFlushHandle | null) => {
    editorFlushRef.current = handle;
  }, []);

  const registerSettingsFlush = useCallback((handle: EditorFlushHandle | null) => {
    settingsFlushRef.current = handle;
  }, []);

  const expandedDefaults = useMemo(() => {
    const set = new Set(data.structure.map((s) => s.id));
    if (selected.type === "lesson" && selected.sectionId) set.add(selected.sectionId);
    if (selected.type === "quiz" && selected.sectionId) set.add(selected.sectionId);
    if (selected.type === "exam" && selected.sectionId) set.add(selected.sectionId);
    if (selected.type === "section") set.add(selected.id);
    return set;
  }, [data.structure, selected]);

  const [expanded, setExpanded] = useState<Set<string>>(expandedDefaults);

  useEffect(() => {
    setSelected(initialSelection);
  }, [initialSelection]);

  useEffect(() => {
    let active = true;
    getPublishValidationAction(data.course.id)
      .then((result) => {
        if (!active) return;
        if (result.success && result.data) setPublishIssues(result.data.issues);
        else setPublishIssues([]);
      })
      .catch(() => {
        if (active) setPublishIssues([]);
      });
    return () => {
      active = false;
    };
  }, [data.course, data.structure]);

  const selectionLabel = useMemo(() => {
    if (selected.type === "course") return undefined;
    if (selected.type === "section") {
      return data.structure.find((section) => section.id === selected.id)?.title;
    }
    for (const section of data.structure) {
      const items =
        section.items.length > 0
          ? section.items
          : section.lessons.map((lesson) => ({ ...lesson, kind: "lesson" as const }));
      const match = items.find((item) => item.id === selected.id);
      if (match) return match.title;
    }
    return undefined;
  }, [selected, data.structure]);

  const needsLeaveConfirm = useCallback(() => {
    return isBlockingStatus(editorSaveStatus) || isBlockingStatus(settingsSaveStatus);
  }, [editorSaveStatus, settingsSaveStatus]);

  const commitSelection = useCallback(
    (item: SelectedItem) => {
      setNavigationNotice("");
      setSwitchError("");
      setEditorSaveStatus("idle");
      setSettingsSaveStatus("idle");
      setSelected(item);
      const params = builderSelectionToSearchParams(item);
      const qs = params.toString();
      const next = qs ? `${pathname}?${qs}` : pathname;
      router.replace(next, { scroll: false });
    },
    [pathname, router]
  );

  const requestSelect = useCallback(
    (item: SelectedItem) => {
      if (selectionEquals(selected, item)) return;
      if (needsLeaveConfirm()) {
        setPendingSelection(item);
        setSwitchError("");
        setSwitchOpen(true);
        return;
      }
      commitSelection(item);
    },
    [selected, needsLeaveConfirm, commitSelection]
  );

  const handleStay = useCallback(() => {
    setSwitchOpen(false);
    setPendingSelection(null);
    setSwitchError("");
  }, []);

  const handleDiscard = useCallback(() => {
    if (!pendingSelection) {
      setSwitchOpen(false);
      return;
    }
    if (isBlockingStatus(settingsSaveStatus) && !settingsFlushRef.current) {
      setSettingsOpen(true);
      setSwitchError(
        "Course settings still have unsaved changes. Save or discard them in Course settings, then try again."
      );
      return;
    }
    if (isBlockingStatus(editorSaveStatus) && !editorFlushRef.current) {
      setSwitchError(
        "Editor changes could not be discarded. Stay on this item, then try again."
      );
      return;
    }
    editorFlushRef.current?.discardLocal();
    settingsFlushRef.current?.discardLocal();
    commitSelection(pendingSelection);
    setPendingSelection(null);
    setSwitchOpen(false);
    setSwitchError("");
  }, [pendingSelection, settingsSaveStatus, editorSaveStatus, commitSelection]);

  const handleSaveAndSwitch = useCallback(async () => {
    if (!pendingSelection) return;
    setSwitchBusy(true);
    setSwitchError("");
    try {
      let settingsOk: boolean;
      if (isBlockingStatus(settingsSaveStatus)) {
        if (!settingsFlushRef.current) {
          setSettingsOpen(true);
          setSwitchError(
            "Course settings still have unsaved changes. Save or discard them in Course settings, then try again."
          );
          return;
        }
        settingsOk = await settingsFlushRef.current.flush();
      } else {
        settingsOk = true;
      }

      let editorOk: boolean;
      if (isBlockingStatus(editorSaveStatus)) {
        if (!editorFlushRef.current) {
          setSwitchError(
            "Editor changes could not be saved. Stay on this item, then try again."
          );
          return;
        }
        editorOk = await editorFlushRef.current.flush();
      } else {
        editorOk = true;
      }

      if (settingsOk && editorOk) {
        commitSelection(pendingSelection);
        setPendingSelection(null);
        setSwitchOpen(false);
      } else {
        setSwitchError("Could not save all changes. Fix errors and try again, or discard.");
      }
    } finally {
      setSwitchBusy(false);
    }
  }, [pendingSelection, settingsSaveStatus, editorSaveStatus, commitSelection]);

  const toggleSection = (sectionId: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(sectionId)) next.delete(sectionId);
      else next.add(sectionId);
      return next;
    });
  };

  const handleAddSection = () => {
    startTransition(async () => {
      const result = await createModuleAction({
        courseId: data.course.id,
        title: `Section ${data.structure.length + 1}`,
      });
      if (result.success && result.data) {
        requestSelect({ type: "section", id: result.data.moduleId });
        setExpanded((prev) => new Set(prev).add(result.data!.moduleId));
        router.refresh();
      }
    });
  };

  const handleAddLesson = (sectionId: string) => {
    const section = data.structure.find((s) => s.id === sectionId);
    const lessonCount =
      section?.items.filter((i) => i.kind === "lesson").length ?? section?.lessons.length ?? 0;
    const title = `Lesson ${lessonCount + 1}`;
    startTransition(async () => {
      const result = await createLessonAction({
        courseId: data.course.id,
        moduleId: sectionId,
        title,
        slug: slugifyTitle(`${title}-${Date.now()}`),
        status: "draft",
      });
      if (result.success && result.data) {
        requestSelect({ type: "lesson", id: result.data.lessonId, sectionId });
        setExpanded((prev) => new Set(prev).add(sectionId));
        router.refresh();
      }
    });
  };

  const handleAddQuiz = (sectionId: string) => {
    const section = data.structure.find((s) => s.id === sectionId);
    const quizCount =
      section?.items.filter((i) => i.kind === "quiz" || i.kind === "exam").length ?? 0;
    const title = `Quiz ${quizCount + 1}`;
    startTransition(async () => {
      const result = await createQuizAction({
        courseId: data.course.id,
        sectionId,
        title,
        status: "draft",
      });
      if (result.success && result.data) {
        requestSelect({ type: "quiz", id: result.data.quizId, sectionId });
        setExpanded((prev) => new Set(prev).add(sectionId));
        router.refresh();
      }
    });
  };

  const handleMoveSection = (sectionId: string, direction: "up" | "down") => {
    startTransition(async () => {
      await reorderModuleAction({ courseId: data.course.id, moduleId: sectionId, direction });
      router.refresh();
    });
  };

  const handleMoveLesson = (lessonId: string, direction: "up" | "down") => {
    startTransition(async () => {
      await reorderLessonAction({ courseId: data.course.id, lessonId, direction });
      router.refresh();
    });
  };

  const handleReorderSections = (sectionIds: string[]) => {
    setIsReordering(true);
    startTransition(async () => {
      const result = await reorderSectionsAction({ courseId: data.course.id, sectionIds });
      setIsReordering(false);
      if (result.success) router.refresh();
    });
  };

  const handleReorderCurriculum = (payload: {
    sectionIds: string[];
    sections: Array<{
      sectionId: string;
      items: Array<{ kind: "lesson" | "quiz" | "exam"; id: string; stepId: string | null }>;
    }>;
  }) => {
    setIsReordering(true);
    startTransition(async () => {
      const result = await reorderCurriculumAction({
        courseId: data.course.id,
        sections: payload.sections.map((s) => ({
          sectionId: s.sectionId,
          items: s.items.map(({ kind, id }) => ({ kind, id })),
        })),
      });
      setIsReordering(false);
      if (result.success) router.refresh();
    });
  };

  const handleDuplicateSection = (sectionId: string) => {
    startTransition(async () => {
      const result = await duplicateSectionAction({ courseId: data.course.id, sectionId });
      if (result.success && result.data) {
        requestSelect({ type: "section", id: result.data.sectionId });
        setExpanded((prev) => new Set(prev).add(result.data!.sectionId));
        router.refresh();
      }
    });
  };

  const handleDuplicateLesson = (sectionId: string, lessonId: string) => {
    startTransition(async () => {
      const result = await duplicateLessonAction({
        courseId: data.course.id,
        sectionId,
        lessonId,
      });
      if (result.success && result.data) {
        requestSelect({ type: "lesson", id: result.data.lessonId, sectionId });
        router.refresh();
      }
    });
  };

  const handleDuplicateQuiz = (sectionId: string, quizId: string) => {
    startTransition(async () => {
      const result = await duplicateQuizAction({
        courseId: data.course.id,
        sectionId,
        quizId,
      });
      if (result.success && result.data) {
        requestSelect({ type: "quiz", id: result.data.quizId, sectionId });
        router.refresh();
      }
    });
  };

  const triggerSave = useCallback(() => {
    setSaveSignal((n) => n + 1);
  }, []);

  const structureProps = {
    structure: data.structure,
    selected,
    onSelect: requestSelect,
    onAddSection: handleAddSection,
    onAddLesson: handleAddLesson,
    onAddQuiz: handleAddQuiz,
    onMoveSection: handleMoveSection,
    onMoveLesson: handleMoveLesson,
    onDeleteSection: (id: string) => setDeleteTarget({ kind: "section", id }),
    onDeleteLesson: (id: string) => setDeleteTarget({ kind: "lesson", id }),
    onDuplicateSection: handleDuplicateSection,
    onDuplicateLesson: handleDuplicateLesson,
    onDuplicateQuiz: handleDuplicateQuiz,
    onReorderSections: handleReorderSections,
    onReorderCurriculum: handleReorderCurriculum,
    expandedSections: expanded,
    onToggleSection: toggleSection,
    isReordering,
    publishIssues,
  };

  return (
    <div className="flex min-h-[calc(100vh-65px)] flex-col bg-slate-50">
      <BuilderHeader
        portal={portal}
        course={data.course}
        saveStatus={saveStatus}
        structureSource={data.structureSource}
        onPublish={() => setPublishOpen(true)}
        onArchive={() => setArchiveOpen(true)}
        onSave={triggerSave}
        onOpenStructure={() => setStructureOpen(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        alwaysShowSettings={focusOnItem}
        canPublish={data.permissions.canPublish}
        selectionLabel={selectionLabel}
      />

      <div className="flex flex-1 overflow-hidden">
        <aside
          className={cn(
            "hidden shrink-0 border-r border-[var(--border)] bg-white lg:flex lg:flex-col",
            structureCollapsed ? "w-12" : "w-72"
          )}
        >
          {structureCollapsed ? (
            <div className="flex flex-1 flex-col items-center gap-2 py-3">
              <button
                type="button"
                className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-sm text-slate-600 hover:bg-slate-100"
                onClick={() => setStructureCollapsed(false)}
                aria-label="Expand curriculum"
                title="Expand curriculum"
              >
                <PanelLeftOpen className="h-5 w-5" />
              </button>
            </div>
          ) : (
            <div className="relative min-h-0 flex-1">
              <button
                type="button"
                className="absolute right-2 top-2 z-10 inline-flex min-h-9 min-w-9 items-center justify-center rounded-sm bg-white text-slate-500 shadow-sm hover:bg-slate-100 hover:text-slate-800"
                onClick={() => setStructureCollapsed(true)}
                aria-label="Collapse curriculum"
                title="Collapse curriculum"
              >
                <PanelLeftClose className="h-4 w-4" />
              </button>
              <div className="h-full overflow-y-auto">
                <CourseStructure {...structureProps} />
              </div>
            </div>
          )}
        </aside>

        <main className="min-w-0 flex-1 overflow-x-hidden overflow-y-auto p-4 sm:p-6 lg:p-8">
          <div
            className={cn(
              "mx-auto w-full min-w-0",
              focusOnItem ? "max-w-6xl" : "max-w-3xl"
            )}
          >
            {navigationNotice && (
              <p role="alert" className="mb-4 rounded-sm bg-amber-50 p-3 text-sm text-amber-900">
                {navigationNotice}
              </p>
            )}
            <ContentEditor
              data={data}
              selected={selected}
              onSaveStatusChange={setEditorSaveStatus}
              saveSignal={saveSignal}
              onRegisterFlush={registerEditorFlush}
              onBackToCourse={() => requestSelect({ type: "course" })}
            />
          </div>
        </main>

        {!focusOnItem ? (
          <aside className="hidden w-80 shrink-0 border-l border-[var(--border)] bg-white xl:block">
            <div className="h-full overflow-y-auto p-6">
              <CourseSettings
                course={data.course}
                instructors={data.instructors}
                isAdmin={isAdmin}
                permissions={data.permissions}
                onSaveStatusChange={setSettingsSaveStatus}
                onRegisterFlush={settingsOpen ? undefined : registerSettingsFlush}
                onPublish={() => setPublishOpen(true)}
                onArchive={() => setArchiveOpen(true)}
              />
            </div>
          </aside>
        ) : null}
      </div>

      <Sheet open={structureOpen} onOpenChange={setStructureOpen} title="Curriculum">
        <CourseStructure
          {...structureProps}
          onSelect={(item) => {
            requestSelect(item);
            setStructureOpen(false);
          }}
        />
      </Sheet>

      <Sheet
        open={settingsOpen}
        onOpenChange={(open) => {
          // Closing while dirty unmounts the form and drops the flush handle — keep open.
          if (!open && isBlockingStatus(settingsSaveStatus)) {
            setNavigationNotice(
              "Save or discard course settings before closing. Unsaved settings would otherwise be lost."
            );
            return;
          }
          if (open) setNavigationNotice("");
          setSettingsOpen(open);
        }}
        title="Course settings"
        side="right"
        mobileOnly={false}
      >
        <CourseSettings
          course={data.course}
          instructors={data.instructors}
          isAdmin={isAdmin}
          permissions={data.permissions}
          onSaveStatusChange={setSettingsSaveStatus}
          onRegisterFlush={registerSettingsFlush}
          onPublish={() => {
            setSettingsOpen(false);
            setPublishOpen(true);
          }}
          onArchive={() => {
            setSettingsOpen(false);
            setArchiveOpen(true);
          }}
        />
      </Sheet>

      <SwitchItemDialog
        open={switchOpen}
        onOpenChange={(open) => {
          if (!open) handleStay();
          else setSwitchOpen(true);
        }}
        onStay={handleStay}
        onDiscard={handleDiscard}
        onSaveAndSwitch={() => {
          void handleSaveAndSwitch();
        }}
        isSaving={switchBusy}
        error={switchError || undefined}
      />

      <PublishDialog open={publishOpen} onOpenChange={setPublishOpen} courseId={data.course.id} saveBlocked={saveBlocked}
        onFix={(target) => {
          if (target.type === "course" || !target.id) requestSelect({ type: "course" });
          else requestSelect({ type: target.type, id: target.id, sectionId: target.sectionId || "" });
        }} />
      <ArchiveDialog open={archiveOpen} onOpenChange={setArchiveOpen} courseId={data.course.id} />

      <DeleteItemDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={deleteTarget?.kind === "section" ? "Remove section" : "Remove lesson"}
        description={
          deleteTarget?.kind === "section"
            ? "This will remove the section and its lessons. Lessons with student progress cannot be deleted."
            : "This lesson will be permanently removed if no student progress exists."
        }
        onConfirm={async () => {
          if (!deleteTarget) return { success: false, error: "No target." };
          if (deleteTarget.kind === "section") {
            const result = await deleteModuleAction({
              courseId: data.course.id,
              moduleId: deleteTarget.id,
            });
            if (result.success) requestSelect({ type: "course" });
            return result;
          }
          const result = await deleteLessonAction({
            courseId: data.course.id,
            lessonId: deleteTarget.id,
          });
          if (result.success) requestSelect({ type: "course" });
          return result;
        }}
      />
    </div>
  );
}
