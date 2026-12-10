"use client";

import type { CourseBuilderData, SaveStatus } from "@/features/courses/types";
import type { SelectedItem } from "./course-structure";
import type { EditorFlushHandle } from "./editor-flush";
import { CourseDetailsForm } from "./course-details-form";
import { ModuleEditor } from "./module-editor";
import { LessonEditor } from "./lesson-editor";
import { QuizEditor } from "./quiz-editor";

interface ContentEditorProps {
  data: CourseBuilderData;
  selected: SelectedItem;
  onSaveStatusChange: (status: SaveStatus) => void;
  saveSignal?: number;
  onRegisterFlush?: (handle: EditorFlushHandle | null) => void;
  onBackToCourse?: () => void;
}

export function ContentEditor({
  data,
  selected,
  onSaveStatusChange,
  saveSignal,
  onRegisterFlush,
  onBackToCourse,
}: ContentEditorProps) {
  if (selected.type === "course") {
    return (
      <CourseDetailsForm
        course={data.course}
        onSaveStatusChange={onSaveStatusChange}
        saveSignal={saveSignal}
        onRegisterFlush={onRegisterFlush}
      />
    );
  }

  if (selected.type === "section") {
    const section = data.structure.find((s) => s.id === selected.id);
    if (!section) {
      return <p className="text-sm text-slate-500">Section not found.</p>;
    }
    return (
      <ModuleEditor
        courseId={data.course.id}
        module={section}
        onSaveStatusChange={onSaveStatusChange}
        saveSignal={saveSignal}
        onRegisterFlush={onRegisterFlush}
      />
    );
  }

  if (selected.type === "quiz" || selected.type === "exam") {
    return (
      <QuizEditor
        key={`${data.course.id}:${selected.id}`}
        courseId={data.course.id}
        quizId={selected.id}
        onSaveStatusChange={onSaveStatusChange}
        saveSignal={saveSignal}
        onRegisterFlush={onRegisterFlush}
      />
    );
  }

  const sectionId = selected.sectionId;
  return (
    <LessonEditor
      key={`${data.course.id}:${selected.id}`}
      courseId={data.course.id}
      lessonId={selected.id}
      moduleId={sectionId}
      onSaveStatusChange={onSaveStatusChange}
      saveSignal={saveSignal}
      onRegisterFlush={onRegisterFlush}
      onBackToCourse={onBackToCourse}
    />
  );
}
