"use client";

import * as React from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  closestCorners,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ClipboardList,
  Copy,
  GripVertical,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  type CurriculumContainers,
  containersToOrderPayload,
  itemDragId,
  parseDragId,
  reorderStructureFromContainers,
  sectionDragId,
  structureToContainers,
} from "@/features/curriculum/dnd-state";
import type { PublishIssue } from "@/features/courses/publish-checks";
import type {
  CourseBuilderSelection,
  CourseStructureModuleItem,
  CurriculumItem,
  StructureItemType,
} from "@/features/courses/types";

export type SelectedItem = CourseBuilderSelection;

interface CourseStructureProps {
  structure: CourseStructureModuleItem[];
  selected: SelectedItem;
  onSelect: (item: SelectedItem) => void;
  onAddSection: () => void;
  onAddLesson: (sectionId: string) => void;
  onAddQuiz: (sectionId: string) => void;
  onMoveSection: (sectionId: string, direction: "up" | "down") => void;
  onMoveLesson: (lessonId: string, direction: "up" | "down") => void;
  onDeleteSection: (sectionId: string) => void;
  onDeleteLesson: (lessonId: string) => void;
  onDuplicateSection?: (sectionId: string) => void;
  onDuplicateLesson?: (sectionId: string, lessonId: string) => void;
  onDuplicateQuiz?: (sectionId: string, quizId: string) => void;
  onReorderSections?: (sectionIds: string[]) => void;
  onReorderCurriculum?: (payload: ReturnType<typeof containersToOrderPayload>) => void;
  expandedSections: Set<string>;
  onToggleSection: (sectionId: string) => void;
  isReordering?: boolean;
  publishIssues?: PublishIssue[];
}

export function CourseStructure({
  structure,
  selected,
  onSelect,
  onAddSection,
  onAddLesson,
  onAddQuiz,
  onMoveSection,
  onMoveLesson,
  onDeleteSection,
  onDeleteLesson,
  onDuplicateSection,
  onDuplicateLesson,
  onDuplicateQuiz,
  onReorderSections,
  onReorderCurriculum,
  expandedSections,
  onToggleSection,
  isReordering,
  publishIssues = [],
}: CourseStructureProps) {
  const [containers, setContainersState] = React.useState<CurriculumContainers>(() =>
    structureToContainers(structure)
  );
  const containersRef = React.useRef(containers);
  const setContainers = React.useCallback(
    (next: CurriculumContainers | ((prev: CurriculumContainers) => CurriculumContainers)) => {
      const resolved = typeof next === "function" ? next(containersRef.current) : next;
      containersRef.current = resolved;
      setContainersState(resolved);
    },
    []
  );
  const [localStructure, setLocalStructure] = React.useState(structure);
  const [activeDragId, setActiveDragId] = React.useState<string | null>(null);
  const [searchQuery, setSearchQuery] = React.useState("");
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const isFiltering = normalizedQuery.length > 0;

  React.useEffect(() => {
    const next = structureToContainers(structure);
    containersRef.current = next;
    setContainersState(next);
    setLocalStructure(structure);
  }, [structure]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const findSectionForItem = (itemDragKey: string): string | null => {
    for (const [sectionId, ids] of Object.entries(containersRef.current.itemsBySection)) {
      if (ids.includes(itemDragKey as never)) return sectionId;
    }
    return null;
  };

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(String(event.active.id));
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);

    const activeParsed = parseDragId(activeId);
    if (!activeParsed || activeParsed.type !== "item") return;

    const activeSection = findSectionForItem(activeId);
    if (!activeSection) return;

    let overSection = findSectionForItem(overId);
    if (!overSection) {
      const overParsed = parseDragId(overId);
      if (overParsed?.type === "section") overSection = overParsed.id;
    }
    if (!overSection || activeSection === overSection) return;

    const prev = containersRef.current;
    const activeItems = [...(prev.itemsBySection[activeSection] || [])];
    const overItems = [...(prev.itemsBySection[overSection] || [])];
    const activeIndex = activeItems.indexOf(activeId as never);
    if (activeIndex === -1) return;

    activeItems.splice(activeIndex, 1);
    const overIndex = overItems.indexOf(overId as never);
    if (overIndex >= 0) overItems.splice(overIndex, 0, activeId as never);
    else overItems.push(activeId as never);

    const next: CurriculumContainers = {
      ...prev,
      itemsBySection: {
        ...prev.itemsBySection,
        [activeSection]: activeItems,
        [overSection]: overItems,
      },
    };
    setContainers(next);
    // Keep rendered rows in sync with container membership during cross-section drag
    setLocalStructure(reorderStructureFromContainers(structure, next));
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);
    if (!over) return;

    const activeId = String(active.id);
    const overId = String(over.id);
    const activeParsed = parseDragId(activeId);
    const overParsed = parseDragId(overId);

    if (activeParsed?.type === "section") {
      const current = containersRef.current;
      const overSectionId =
        overParsed?.type === "section" ? overParsed.id : findSectionForItem(overId);
      if (!overSectionId) return;

      const oldIndex = current.sectionOrder.indexOf(activeParsed.id);
      const newIndex = current.sectionOrder.indexOf(overSectionId);
      if (oldIndex === -1 || newIndex === -1 || oldIndex === newIndex) return;

      const nextContainers: CurriculumContainers = {
        ...current,
        sectionOrder: arrayMove(current.sectionOrder, oldIndex, newIndex),
      };
      setContainers(nextContainers);
      setLocalStructure(reorderStructureFromContainers(structure, nextContainers));
      onReorderSections?.(nextContainers.sectionOrder);
      return;
    }

    if (activeParsed?.type !== "item") return;

    // Cross-section moves are applied in onDragOver; by dragEnd the item already
    // lives in the destination section inside containersRef.
    const current = containersRef.current;
    let nextContainers = current;

    const activeSection = findSectionForItem(activeId);
    if (!activeSection) return;

    let overSection = findSectionForItem(overId);
    if (!overSection && overParsed?.type === "section") overSection = overParsed.id;

    // If dragOver never fired (same-section reorder only), apply arrayMove now.
    // If already moved across sections, refine order within the destination when
    // dropping on another item.
    if (overSection && activeSection === overSection) {
      const items = [...(current.itemsBySection[activeSection] || [])];
      const oldIndex = items.indexOf(activeId as never);
      const newIndex =
        overParsed?.type === "section" ? oldIndex : items.indexOf(overId as never);

      if (oldIndex !== -1 && newIndex !== -1 && oldIndex !== newIndex) {
        nextContainers = {
          ...current,
          itemsBySection: {
            ...current.itemsBySection,
            [activeSection]: arrayMove(items, oldIndex, newIndex),
          },
        };
        setContainers(nextContainers);
      }
    } else if (overSection && activeSection !== overSection) {
      // Fallback if onDragOver did not run (e.g. fast drop onto empty/collapsed section)
      const activeItems = [...(current.itemsBySection[activeSection] || [])];
      const overItems = [...(current.itemsBySection[overSection] || [])];
      const activeIndex = activeItems.indexOf(activeId as never);
      if (activeIndex !== -1) {
        activeItems.splice(activeIndex, 1);
        const overIndex = overItems.indexOf(overId as never);
        if (overIndex >= 0) overItems.splice(overIndex, 0, activeId as never);
        else overItems.push(activeId as never);

        nextContainers = {
          ...current,
          itemsBySection: {
            ...current.itemsBySection,
            [activeSection]: activeItems,
            [overSection]: overItems,
          },
        };
        setContainers(nextContainers);
      }
    }

    // Always persist final container state (including cross-section moves from dragOver)
    setLocalStructure(reorderStructureFromContainers(structure, nextContainers));
    onReorderCurriculum?.(containersToOrderPayload(structure, nextContainers));
  };

  const displayStructure = localStructure.length ? localStructure : structure;
  const activeOverlay = activeDragId ? findOverlayItem(displayStructure, activeDragId) : null;

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
    >
      <div className="flex h-full flex-col">
        <div className="border-b border-slate-100 px-4 py-3">
          <button
            type="button"
            onClick={() => onSelect({ type: "course" })}
            className={cn(
              "w-full rounded-sm px-3 py-2 text-left text-sm font-medium focus:outline-none focus:ring-2 focus:ring-brand-500",
              selected.type === "course"
                ? "bg-brand-50 text-brand-800"
                : "text-slate-700 hover:bg-slate-50"
            )}
          >
            Course details
          </button>
        </div>

        <div className="flex items-center justify-between px-4 py-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Curriculum
            </p>
            {isReordering && (
              <p className="text-[10px] text-brand-600" aria-live="polite">
                Saving order…
              </p>
            )}
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onAddSection}
            aria-label="Add section"
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {displayStructure.length > 0 ? (
          <div className="px-4 pb-3">
            <label className="relative block">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                aria-hidden
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search curriculum…"
                aria-label="Search curriculum"
                className="h-9 w-full rounded-sm border border-[var(--border)] bg-white py-1.5 pl-8 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-brand-500"
              />
            </label>
          </div>
        ) : null}

        <div className="flex-1 overflow-y-auto px-2 pb-4">
          {displayStructure.length === 0 ? (
            <div className="px-2 py-6 text-center text-sm text-slate-500">
              <p>No sections yet.</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="mt-3"
                onClick={onAddSection}
              >
                Add section
              </Button>
            </div>
          ) : (
            <SortableContext
              items={containers.sectionOrder.map(sectionDragId)}
              strategy={verticalListSortingStrategy}
            >
              <ul className="space-y-1" role="tree" aria-label="Course curriculum">
                {displayStructure.map((section, sIdx) => {
                  const sectionItems: CurriculumItem[] =
                    section.items.length > 0
                      ? section.items
                      : section.lessons.map((l) => ({ ...l, kind: "lesson" as const }));
                  const sectionMatches =
                    !isFiltering || section.title.toLowerCase().includes(normalizedQuery);
                  const matchingItemIds = isFiltering
                    ? new Set(
                        sectionItems
                          .filter((item) => item.title.toLowerCase().includes(normalizedQuery))
                          .map((item) => item.id)
                      )
                    : null;
                  const hasMatchingItems = matchingItemIds
                    ? matchingItemIds.size > 0
                    : true;
                  if (isFiltering && !sectionMatches && !hasMatchingItems) {
                    return null;
                  }

                  return (
                    <SortableSectionRow
                      key={section.id}
                      section={section}
                      sIdx={sIdx}
                      totalSections={displayStructure.length}
                      selected={selected}
                      expanded={isFiltering || expandedSections.has(section.id)}
                      itemIds={containers.itemsBySection[section.id] ?? []}
                      onSelect={onSelect}
                      onToggleSection={onToggleSection}
                      onAddLesson={onAddLesson}
                      onAddQuiz={onAddQuiz}
                      onMoveSection={onMoveSection}
                      onMoveLesson={onMoveLesson}
                      onDeleteSection={onDeleteSection}
                      onDeleteLesson={onDeleteLesson}
                      onDuplicateSection={onDuplicateSection}
                      onDuplicateLesson={onDuplicateLesson}
                      onDuplicateQuiz={onDuplicateQuiz}
                      filterItemIds={
                        isFiltering && !sectionMatches ? matchingItemIds : null
                      }
                      hideAddActions={isFiltering}
                      publishIssues={publishIssues}
                    />
                  );
                })}
              </ul>
              {isFiltering &&
              !displayStructure.some((section) => {
                const sectionItems: CurriculumItem[] =
                  section.items.length > 0
                    ? section.items
                    : section.lessons.map((l) => ({ ...l, kind: "lesson" as const }));
                return (
                  section.title.toLowerCase().includes(normalizedQuery) ||
                  sectionItems.some((item) =>
                    item.title.toLowerCase().includes(normalizedQuery)
                  )
                );
              }) ? (
                <p className="px-3 py-6 text-center text-sm text-slate-500">
                  No matches for “{searchQuery.trim()}”.
                </p>
              ) : null}
            </SortableContext>
          )}
        </div>

        <div className="border-t border-slate-100 p-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="w-full"
            onClick={onAddSection}
          >
            <Plus className="mr-1.5 h-4 w-4" />
            Add section
          </Button>
        </div>
      </div>

      <DragOverlay dropAnimation={null}>
        {activeOverlay ? (
          <div className="rounded-sm border border-brand-200 bg-white px-3 py-2 text-sm shadow-md">
            {activeOverlay.title}
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}

function findOverlayItem(structure: CourseStructureModuleItem[], dragId: string) {
  const parsed = parseDragId(dragId);
  if (!parsed) return null;
  if (parsed.type === "section") {
    const section = structure.find((s) => s.id === parsed.id);
    return section ? { title: section.title } : null;
  }
  for (const section of structure) {
    const items =
      section.items.length > 0
        ? section.items
        : section.lessons.map((l) => ({ ...l, kind: "lesson" as const }));
    const item = items.find((i) => i.id === parsed.id && i.kind === parsed.kind);
    if (item) return { title: item.title };
  }
  return null;
}

interface SortableSectionRowProps {
  section: CourseStructureModuleItem;
  sIdx: number;
  totalSections: number;
  selected: SelectedItem;
  expanded: boolean;
  itemIds: string[];
  onSelect: (item: SelectedItem) => void;
  onToggleSection: (sectionId: string) => void;
  onAddLesson: (sectionId: string) => void;
  onAddQuiz: (sectionId: string) => void;
  onMoveSection: (sectionId: string, direction: "up" | "down") => void;
  onMoveLesson: (lessonId: string, direction: "up" | "down") => void;
  onDeleteSection: (sectionId: string) => void;
  onDeleteLesson: (lessonId: string) => void;
  onDuplicateSection?: (sectionId: string) => void;
  onDuplicateLesson?: (sectionId: string, lessonId: string) => void;
  onDuplicateQuiz?: (sectionId: string, quizId: string) => void;
  /** When set, only show these item ids (search filter within a non-matching section title). */
  filterItemIds?: Set<string> | null;
  hideAddActions?: boolean;
  publishIssues?: PublishIssue[];
}

function SortableSectionRow({
  section,
  sIdx,
  totalSections,
  selected,
  expanded,
  itemIds,
  onSelect,
  onToggleSection,
  onAddLesson,
  onAddQuiz,
  onMoveSection,
  onMoveLesson,
  onDeleteSection,
  onDeleteLesson,
  onDuplicateSection,
  onDuplicateLesson,
  onDuplicateQuiz,
  filterItemIds = null,
  hideAddActions = false,
  publishIssues = [],
}: SortableSectionRowProps) {
  const id = sectionDragId(section.id);
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isSectionSelected = selected.type === "section" && selected.id === section.id;
  const items: CurriculumItem[] =
    section.items.length > 0
      ? section.items
      : section.lessons.map((l) => ({ ...l, kind: "lesson" as const }));
  const visibleItems = filterItemIds
    ? items.filter((item) => filterItemIds.has(item.id))
    : items;
  const lessonItems = visibleItems.filter((i) => i.kind === "lesson");

  return (
    <li
      ref={setNodeRef}
      style={style}
      role="treeitem"
      aria-expanded={expanded}
      aria-selected={isSectionSelected}
      className={cn(isDragging && "opacity-50")}
    >
      <div
        className={cn(
          "group flex items-center gap-1 rounded-sm pr-1",
          isSectionSelected ? "bg-brand-50" : "hover:bg-slate-50"
        )}
      >
        <button
          type="button"
          className="cursor-grab touch-none rounded p-1 text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500 active:cursor-grabbing"
          aria-label={`Drag section ${section.title}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => onToggleSection(section.id)}
          className="rounded p-1 text-slate-400 hover:text-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500"
          aria-label={expanded ? "Collapse section" : "Expand section"}
        >
          {expanded ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => onSelect({ type: "section", id: section.id })}
          className="min-w-0 flex-1 truncate rounded-sm px-1 py-2 text-left text-sm font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
        >
          {section.title}
        </button>
        {!hideAddActions ? (
          <div className="hidden items-center gap-0.5 group-focus-within:flex group-hover:flex">
            <MoveButtons
              onUp={() => onMoveSection(section.id, "up")}
              onDown={() => onMoveSection(section.id, "down")}
              disableUp={sIdx === 0}
              disableDown={sIdx === totalSections - 1}
              label={`Section ${section.title}`}
            />
            {onDuplicateSection && (
              <IconButton
                label={`Duplicate section ${section.title}`}
                onClick={() => onDuplicateSection(section.id)}
              >
                <Copy className="h-3.5 w-3.5" />
              </IconButton>
            )}
            <IconButton
              label={`Delete section ${section.title}`}
              onClick={() => onDeleteSection(section.id)}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </IconButton>
          </div>
        ) : null}
      </div>

      {expanded && (
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          <ul className="ml-5 mt-1 space-y-0.5 border-l border-[var(--border)] pl-2" role="group">
            {visibleItems.length === 0 ? (
              <li className="px-2 py-2 text-xs text-slate-500">
                No content yet.{" "}
                {!hideAddActions ? (
                  <>
                    <button
                      type="button"
                      className="text-brand-600 underline focus:outline-none focus:ring-2 focus:ring-brand-500"
                      onClick={() => onAddLesson(section.id)}
                    >
                      Add lesson
                    </button>
                    {" · "}
                    <button
                      type="button"
                      className="text-brand-600 underline focus:outline-none focus:ring-2 focus:ring-brand-500"
                      onClick={() => onAddQuiz(section.id)}
                    >
                      Add quiz
                    </button>
                  </>
                ) : null}
              </li>
            ) : (
              visibleItems.map((item) => {
                if (item.kind === "lesson") {
                  const lessonIdx = lessonItems.findIndex((l) => l.id === item.id);
                  return (
                    <SortableItemRow
                      key={itemDragId(item)}
                      dragId={itemDragId(item)}
                      item={item}
                      sectionId={section.id}
                      selected={selected}
                      onSelect={onSelect}
                      onMoveUp={() => onMoveLesson(item.id, "up")}
                      onMoveDown={() => onMoveLesson(item.id, "down")}
                      disableUp={lessonIdx <= 0}
                      disableDown={lessonIdx >= lessonItems.length - 1}
                      onDelete={() => onDeleteLesson(item.id)}
                      onDuplicate={
                        onDuplicateLesson ? () => onDuplicateLesson(section.id, item.id) : undefined
                      }
                      itemIssues={publishIssues.filter(
                        (issue) => issue.target.type === "lesson" && issue.target.id === item.id
                      )}
                    />
                  );
                }

                if (item.kind === "quiz" || item.kind === "exam") {
                  return (
                    <SortableItemRow
                      key={itemDragId(item)}
                      dragId={itemDragId(item)}
                      item={item}
                      sectionId={section.id}
                      selected={selected}
                      onSelect={onSelect}
                      onDuplicate={
                        onDuplicateQuiz ? () => onDuplicateQuiz(section.id, item.id) : undefined
                      }
                      isQuiz
                      itemIssues={publishIssues.filter(
                        (issue) => issue.target.type === "quiz" && issue.target.id === item.id
                      )}
                    />
                  );
                }

                return null;
              })
            )}
            {!hideAddActions ? (
              <li className="flex flex-col gap-0.5 px-1 py-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-full justify-start text-xs"
                  onClick={() => onAddLesson(section.id)}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add lesson
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-8 w-full justify-start text-xs"
                  onClick={() => onAddQuiz(section.id)}
                >
                  <Plus className="mr-1 h-3.5 w-3.5" />
                  Add quiz
                </Button>
              </li>
            ) : null}
          </ul>
        </SortableContext>
      )}
    </li>
  );
}

interface SortableItemRowProps {
  dragId: string;
  item: CurriculumItem;
  sectionId: string;
  selected: SelectedItem;
  onSelect: (item: SelectedItem) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  disableUp?: boolean;
  disableDown?: boolean;
  onDelete?: () => void;
  onDuplicate?: () => void;
  isQuiz?: boolean;
  itemIssues?: PublishIssue[];
}

function SortableItemRow({
  dragId,
  item,
  sectionId,
  selected,
  onSelect,
  onMoveUp,
  onMoveDown,
  disableUp,
  disableDown,
  onDelete,
  onDuplicate,
  isQuiz,
  itemIssues = [],
}: SortableItemRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: dragId,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const isLessonSelected = selected.type === "lesson" && selected.id === item.id;
  const isQuizSelected =
    (selected.type === "quiz" || selected.type === "exam") && selected.id === item.id;
  const hasError = itemIssues.some((issue) => issue.severity === "error");
  const issueTitle = itemIssues[0]?.message;

  return (
    <li ref={setNodeRef} style={style} className={cn(isDragging && "opacity-50")}>
      <div
        className={cn(
          "group flex items-center gap-1 rounded-sm",
          isLessonSelected || isQuizSelected ? "bg-brand-50" : "hover:bg-slate-50"
        )}
      >
        <button
          type="button"
          className="cursor-grab touch-none rounded p-0.5 text-slate-300 hover:text-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500 active:cursor-grabbing"
          aria-label={`Drag ${item.title}`}
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-3 w-3 shrink-0" />
        </button>
        <button
          type="button"
          onClick={() => {
            if (item.kind === "lesson") {
              onSelect({ type: "lesson", id: item.id, sectionId });
            } else {
              onSelect({
                type: item.kind === "exam" ? "exam" : "quiz",
                id: item.id,
                sectionId,
              });
            }
          }}
          className={cn(
            "flex min-w-0 flex-1 items-center gap-1.5 rounded-sm px-1 py-1.5 text-left text-sm focus:outline-none focus:ring-2 focus:ring-brand-500",
            isQuiz ? "text-slate-600" : "text-slate-700"
          )}
          title={issueTitle}
        >
          {isQuiz && <ClipboardList className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden />}
          <span className="truncate">{item.title}</span>
          {itemIssues.length > 0 ? (
            <Badge
              variant={hasError ? "danger" : "warning"}
              className="shrink-0 px-1.5 py-0 normal-case"
              title={issueTitle}
            >
              {itemIssues.length}
            </Badge>
          ) : null}
          {isQuiz && <span className="ml-auto text-[10px] uppercase text-slate-400">Quiz</span>}
        </button>
        <div className="hidden items-center gap-0.5 group-focus-within:flex group-hover:flex">
          {onMoveUp && onMoveDown && (
            <MoveButtons
              onUp={onMoveUp}
              onDown={onMoveDown}
              disableUp={disableUp}
              disableDown={disableDown}
              label={item.title}
            />
          )}
          {onDuplicate && (
            <IconButton label={`Duplicate ${item.title}`} onClick={onDuplicate}>
              <Copy className="h-3.5 w-3.5" />
            </IconButton>
          )}
          {onDelete && (
            <IconButton label={`Delete ${item.title}`} onClick={onDelete}>
              <Trash2 className="h-3.5 w-3.5" />
            </IconButton>
          )}
        </div>
      </div>
    </li>
  );
}

function MoveButtons({
  onUp,
  onDown,
  disableUp,
  disableDown,
  label,
}: {
  onUp: () => void;
  onDown: () => void;
  disableUp?: boolean;
  disableDown?: boolean;
  label: string;
}) {
  return (
    <>
      <IconButton label={`Move ${label} up`} onClick={onUp} disabled={disableUp}>
        <ChevronUp className="h-3.5 w-3.5" />
      </IconButton>
      <IconButton label={`Move ${label} down`} onClick={onDown} disabled={disableDown}>
        <ChevronDown className="h-3.5 w-3.5" />
      </IconButton>
    </>
  );
}

function IconButton({
  children,
  label,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:opacity-30"
    >
      {children}
    </button>
  );
}

export function itemTypeLabel(type: StructureItemType): string {
  switch (type) {
    case "section":
    case "module":
      return "Section";
    case "lesson":
      return "Lesson";
    case "quiz":
    case "exam":
      return "Quiz";
    default:
      return "Item";
  }
}
