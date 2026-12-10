"use client";

import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { RichTextEditor } from "@/components/courses/builder/rich-text-editor";
import { updateCourseAction } from "@/features/courses/actions";
import type { CourseBuilderCourse, SaveStatus } from "@/features/courses/types";
import type { EditorFlushHandle } from "./editor-flush";

interface CourseDetailsFormProps {
  course: CourseBuilderCourse;
  onSaveStatusChange: (status: SaveStatus) => void;
  saveSignal?: number;
  onRegisterFlush?: (handle: EditorFlushHandle | null) => void;
}

function outcomesToText(outcomes: string[]): string {
  return outcomes.join("\n");
}

function textToOutcomes(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

export function CourseDetailsForm({
  course,
  onSaveStatusChange,
  saveSignal,
  onRegisterFlush,
}: CourseDetailsFormProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [title, setTitle] = useState(course.title);
  const [slug, setSlug] = useState(course.slug);
  const [description, setDescription] = useState(course.description || "");
  const [excerpt, setExcerpt] = useState(course.excerpt || "");
  const [certificateTitle, setCertificateTitle] = useState(course.certificateTitle || "");
  const [level, setLevel] = useState(course.level || "");
  const [studyTimeMinutes, setStudyTimeMinutes] = useState(
    course.studyTimeMinutes != null ? String(course.studyTimeMinutes) : ""
  );
  const [learningOutcomesText, setLearningOutcomesText] = useState(
    outcomesToText(course.learningOutcomes || [])
  );
  const [error, setError] = useState<string | null>(null);

  const titleRef = useRef(title);
  const slugRef = useRef(slug);
  const descriptionRef = useRef(description);
  const excerptRef = useRef(excerpt);
  const certificateTitleRef = useRef(certificateTitle);
  const levelRef = useRef(level);
  const studyTimeMinutesRef = useRef(studyTimeMinutes);
  const learningOutcomesTextRef = useRef(learningOutcomesText);
  titleRef.current = title;
  slugRef.current = slug;
  descriptionRef.current = description;
  excerptRef.current = excerpt;
  certificateTitleRef.current = certificateTitle;
  levelRef.current = level;
  studyTimeMinutesRef.current = studyTimeMinutes;
  learningOutcomesTextRef.current = learningOutcomesText;

  const resetFromCourse = useCallback(() => {
    setTitle(course.title);
    setSlug(course.slug);
    setDescription(course.description || "");
    setExcerpt(course.excerpt || "");
    setCertificateTitle(course.certificateTitle || "");
    setLevel(course.level || "");
    setStudyTimeMinutes(course.studyTimeMinutes != null ? String(course.studyTimeMinutes) : "");
    setLearningOutcomesText(outcomesToText(course.learningOutcomes || []));
    setError(null);
  }, [course]);

  useEffect(() => {
    resetFromCourse();
  }, [resetFromCourse]);

  const handleSave = useCallback(async (): Promise<boolean> => {
    onSaveStatusChange("saving");
    setError(null);

    const rawMinutes = studyTimeMinutesRef.current.trim();
    let studyTimeMinutesValue: number | null = null;
    if (rawMinutes !== "") {
      const parsed = Number(rawMinutes);
      if (!Number.isInteger(parsed) || parsed < 0) {
        setError("Study time must be a whole number of minutes (0 or greater), or left blank.");
        onSaveStatusChange("error");
        return false;
      }
      studyTimeMinutesValue = parsed;
    }

    const result = await updateCourseAction({
      courseId: course.id,
      title: titleRef.current,
      slug: slugRef.current,
      description: descriptionRef.current,
      excerpt: excerptRef.current,
      certificateTitle: certificateTitleRef.current,
      level: levelRef.current,
      studyTimeMinutes: studyTimeMinutesValue,
      learningOutcomes: textToOutcomes(learningOutcomesTextRef.current),
    });
    if (result.success) {
      onSaveStatusChange("saved");
      router.refresh();
      return true;
    }
    setError(result.error);
    onSaveStatusChange("error");
    return false;
  }, [course.id, onSaveStatusChange, router]);

  useEffect(() => {
    if (saveSignal && saveSignal > 0) {
      startTransition(() => {
        void handleSave();
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveSignal]);

  useEffect(() => {
    if (!onRegisterFlush) return;
    onRegisterFlush({
      flush: async () => handleSave(),
      discardLocal: () => {
        resetFromCourse();
        onSaveStatusChange("idle");
      },
    });
    return () => onRegisterFlush(null);
  }, [onRegisterFlush, handleSave, resetFromCourse, onSaveStatusChange]);

  return (
    <div className="max-w-full min-w-0 space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Course</p>
        <h2 className="mt-1 text-xl font-bold text-slate-900">Course details</h2>
      </div>

      {error && (
        <p className="rounded-sm bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <div className="space-y-4">
        <div>
          <Label htmlFor="course-title">Title</Label>
          <Input
            id="course-title"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              onSaveStatusChange("unsaved");
            }}
          />
        </div>
        <div>
          <Label htmlFor="course-certificate-title">Certificate title</Label>
          <Input
            id="course-certificate-title"
            value={certificateTitle}
            onChange={(e) => {
              setCertificateTitle(e.target.value);
              onSaveStatusChange("unsaved");
            }}
            placeholder="Leave blank to use the course title"
          />
          <p className="mt-1 text-xs text-slate-500">
            Shown on certificates when the course-title overlay is enabled. Catalog and course pages
            still use Title above.
          </p>
        </div>
        <div>
          <Label htmlFor="course-slug">Slug</Label>
          <Input
            id="course-slug"
            value={slug}
            onChange={(e) => {
              setSlug(e.target.value);
              onSaveStatusChange("unsaved");
            }}
          />
        </div>
        <div>
          <Label htmlFor="course-level">Level</Label>
          <Input
            id="course-level"
            value={level}
            onChange={(e) => {
              setLevel(e.target.value);
              onSaveStatusChange("unsaved");
            }}
            placeholder="e.g. Beginner"
          />
          <p className="mt-1 text-xs text-slate-500">Shown on the public course overview when set.</p>
        </div>
        <div>
          <Label htmlFor="course-study-time">Study time (minutes)</Label>
          <Input
            id="course-study-time"
            type="number"
            min={0}
            step={1}
            value={studyTimeMinutes}
            onChange={(e) => {
              setStudyTimeMinutes(e.target.value);
              onSaveStatusChange("unsaved");
            }}
            placeholder="Optional — leave blank to sum lesson durations"
          />
        </div>
        <div>
          <Label htmlFor="course-outcomes">Learning outcomes</Label>
          <Textarea
            id="course-outcomes"
            value={learningOutcomesText}
            rows={5}
            onChange={(e) => {
              setLearningOutcomesText(e.target.value);
              onSaveStatusChange("unsaved");
            }}
            placeholder={"One outcome per line\nIdentify common treatments\nDescribe basic tests"}
          />
          <p className="mt-1 text-xs text-slate-500">
            One outcome per line. The public page shows up to three in the hero.
          </p>
        </div>
        <div>
          <Label htmlFor="course-excerpt">Short description</Label>
          <Textarea
            id="course-excerpt"
            value={excerpt}
            rows={3}
            onChange={(e) => {
              setExcerpt(e.target.value);
              onSaveStatusChange("unsaved");
            }}
          />
          <p className="mt-1 text-xs text-slate-500">
            Plain text summary for cards and catalog listings.
          </p>
        </div>
        <div>
          <Label htmlFor="course-description">Full description</Label>
          <p className="mb-2 text-xs text-slate-500">
            Rich text for the public course page. Migrated LearnDash HTML can be edited visually or
            via HTML source.
          </p>
          <RichTextEditor
            value={description}
            onChange={({ html }) => {
              setDescription(html);
              onSaveStatusChange("unsaved");
            }}
            placeholder="Describe this course…"
            courseId={course.id}
            allowHtmlSource
          />
        </div>
      </div>

      <Button
        type="button"
        onClick={() => {
          startTransition(() => {
            void handleSave();
          });
        }}
        isLoading={isPending}
      >
        Save course details
      </Button>
    </div>
  );
}
