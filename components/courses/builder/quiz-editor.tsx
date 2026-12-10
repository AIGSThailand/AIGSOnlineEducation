"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  deleteQuizQuestionAction,
  getQuizForEdit,
  reorderQuizQuestionAction,
  updateQuizAction,
  upsertQuizQuestionAction,
  type QuizQuestionForEdit,
} from "@/features/quizzes/actions";
import type { SaveStatus } from "@/features/courses/types";
import { cn } from "@/lib/utils";
import type { EditorFlushHandle } from "./editor-flush";

const AUTOSAVE_MS = 1200;

interface QuizEditorProps {
  courseId: string;
  quizId: string;
  onSaveStatusChange: (status: SaveStatus) => void;
  saveSignal?: number;
  onRegisterFlush?: (handle: EditorFlushHandle | null) => void;
}

type QuizView = "questions" | "settings" | "preview";

type QuizForm = {
  title: string;
  slug: string;
  description: string;
  status: "draft" | "published" | "archived";
  passingPercentage: number;
  timeLimitSeconds: string;
  maxAttempts: string;
  requireAllQuestions: boolean;
  randomizeQuestions: boolean;
};

type OptionDraft = {
  key: string;
  answerText: string;
  isCorrect: boolean;
  feedback: string;
};

type QuestionDraft = {
  questionId?: string;
  title: string;
  questionText: string;
  questionType: "single_choice" | "multiple_choice" | "true_false" | "essay";
  defaultPoints: number;
  explanation: string;
  options: OptionDraft[];
};

function emptyQuestionDraft(
  type: QuestionDraft["questionType"] = "single_choice"
): QuestionDraft {
  const base: QuestionDraft = {
    title: "",
    questionText: "",
    questionType: type,
    defaultPoints: 1,
    explanation: "",
    options: [],
  };
  if (type === "true_false") {
    base.options = [
      { key: "tf-true", answerText: "True", isCorrect: true, feedback: "" },
      { key: "tf-false", answerText: "False", isCorrect: false, feedback: "" },
    ];
  } else if (type === "single_choice" || type === "multiple_choice") {
    base.options = [
      { key: crypto.randomUUID(), answerText: "", isCorrect: true, feedback: "" },
      { key: crypto.randomUUID(), answerText: "", isCorrect: false, feedback: "" },
    ];
  }
  return base;
}

function fromServerQuestion(q: QuizQuestionForEdit): QuestionDraft {
  const type = (
    ["single_choice", "multiple_choice", "true_false", "essay"].includes(q.questionType)
      ? q.questionType
      : "essay"
  ) as QuestionDraft["questionType"];

  return {
    questionId: q.id,
    title: q.title || "",
    questionText: q.questionText,
    questionType: type,
    defaultPoints: q.defaultPoints,
    explanation: q.explanation || "",
    options:
      q.options.length > 0
        ? q.options.map((o) => ({
            key: o.id,
            answerText: o.answerText,
            isCorrect: o.isCorrect,
            feedback: o.feedback || "",
          }))
        : type === "essay"
          ? []
          : emptyQuestionDraft(type).options,
  };
}

/** Same rules as publish-checks / validateOptionsForType for choice questions. */
function hasValidChoiceAnswers(
  questionType: string,
  options: Array<{ answerText: string; isCorrect: boolean }>
): boolean {
  if (!["single_choice", "multiple_choice", "true_false"].includes(questionType)) {
    return true;
  }
  const correct = options.filter((option) => option.isCorrect).length;
  if (options.length < 2 || options.some((option) => !option.answerText.trim()) || correct === 0) {
    return false;
  }
  if (questionType !== "multiple_choice" && correct !== 1) return false;
  return true;
}

function isChoiceType(questionType: string): boolean {
  return ["single_choice", "multiple_choice", "true_false"].includes(questionType);
}

export function QuizEditor({
  courseId,
  quizId,
  onSaveStatusChange,
  saveSignal,
  onRegisterFlush,
}: QuizEditorProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<QuizView>("questions");
  const [form, setForm] = useState<QuizForm>({
    title: "",
    slug: "",
    description: "",
    status: "draft",
    passingPercentage: 80,
    timeLimitSeconds: "",
    maxAttempts: "",
    requireAllQuestions: true,
    randomizeQuestions: false,
  });
  const [questions, setQuestions] = useState<QuizQuestionForEdit[]>([]);
  const [wordpressQuizId, setWordpressQuizId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editing, setEditing] = useState<QuestionDraft | null>(null);
  const [questionBusy, setQuestionBusy] = useState(false);
  const [questionError, setQuestionError] = useState<string | null>(null);

  const formRef = useRef(form);
  const dirtyRef = useRef(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const editingRef = useRef<QuestionDraft | null>(null);
  const questionDraftDirtyRef = useRef(false);
  const requestIdRef = useRef(0);

  formRef.current = form;
  dirtyRef.current = dirty;
  editingRef.current = editing;

  const questionStats = useMemo(() => {
    let totalPoints = 0;
    let missingAnswers = 0;

    for (const question of questions) {
      if (editing?.questionId === question.id) continue;
      totalPoints += question.defaultPoints;
      if (isChoiceType(question.questionType) && !hasValidChoiceAnswers(question.questionType, question.options)) {
        missingAnswers += 1;
      }
    }

    if (editing) {
      totalPoints += editing.defaultPoints;
      if (isChoiceType(editing.questionType) && !hasValidChoiceAnswers(editing.questionType, editing.options)) {
        missingAnswers += 1;
      }
    }

    const questionCount = questions.length + (editing && !editing.questionId ? 1 : 0);
    return { totalPoints, questionCount, missingAnswers };
  }, [questions, editing]);

  const markQuestionDirty = useCallback(() => {
    questionDraftDirtyRef.current = true;
    onSaveStatusChange("unsaved");
  }, [onSaveStatusChange]);

  const openQuestionDraft = useCallback(
    (draft: QuestionDraft) => {
      setQuestionError(null);
      setView("questions");
      setEditing(draft);
      editingRef.current = draft;
      questionDraftDirtyRef.current = true;
      onSaveStatusChange("unsaved");
    },
    [onSaveStatusChange]
  );

  const patchEditing = useCallback(
    (updater: (prev: QuestionDraft) => QuestionDraft) => {
      setEditing((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        editingRef.current = next;
        return next;
      });
      markQuestionDirty();
    },
    [markQuestionDirty]
  );

  const cancelQuestionDraft = useCallback(() => {
    setEditing(null);
    editingRef.current = null;
    questionDraftDirtyRef.current = false;
    setQuestionError(null);
    if (!dirtyRef.current) onSaveStatusChange("idle");
  }, [onSaveStatusChange]);

  const reload = useCallback(async (token: number) => {
    const result = await getQuizForEdit(courseId, quizId);
    if (token !== requestIdRef.current) return false;

    if (result.success && result.data) {
      setForm({
        title: result.data.title,
        slug: result.data.slug,
        description: result.data.description || "",
        status: result.data.status as QuizForm["status"],
        passingPercentage: result.data.passingPercentage,
        timeLimitSeconds:
          result.data.timeLimitSeconds != null ? String(result.data.timeLimitSeconds) : "",
        maxAttempts: result.data.maxAttempts != null ? String(result.data.maxAttempts) : "",
        requireAllQuestions: result.data.requireAllQuestions,
        randomizeQuestions: result.data.randomizeQuestions,
      });
      setQuestions(result.data.questions);
      setWordpressQuizId(result.data.wordpressQuizId);
      setError(null);
      return true;
    }
    setError(result.success ? "Quiz not found." : result.error);
    return false;
  }, [courseId, quizId]);

  const persist = useCallback(
    async (opts?: { refresh?: boolean }) => {
      const current = formRef.current;
      if (!current.title.trim() || !current.slug.trim()) {
        return { success: false as const, error: "Title and slug are required." };
      }

      setIsSaving(true);
      onSaveStatusChange("saving");
      setError(null);

      const timeLimit = current.timeLimitSeconds.trim()
        ? Number(current.timeLimitSeconds)
        : null;
      const maxAttempts = current.maxAttempts.trim() ? Number(current.maxAttempts) : null;

      const result = await updateQuizAction({
        courseId,
        quizId,
        title: current.title,
        slug: current.slug,
        description: current.description,
        status: current.status,
        passingPercentage: current.passingPercentage,
        timeLimitSeconds: Number.isFinite(timeLimit) && timeLimit && timeLimit > 0 ? timeLimit : null,
        maxAttempts:
          Number.isFinite(maxAttempts) && maxAttempts && maxAttempts > 0 ? maxAttempts : null,
        requireAllQuestions: current.requireAllQuestions,
        randomizeQuestions: current.randomizeQuestions,
      });

      setIsSaving(false);

      if (result.success) {
        setDirty(false);
        dirtyRef.current = false;
        onSaveStatusChange("saved");
        if (opts?.refresh) router.refresh();
      } else {
        setError(result.error);
        onSaveStatusChange("error");
      }
      return result;
    },
    [courseId, quizId, onSaveStatusChange, router]
  );

  const scheduleAutosave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      if (!dirtyRef.current) return;
      startTransition(() => {
        void persist();
      });
    }, AUTOSAVE_MS);
  }, [persist]);

  const patchForm = useCallback(
    (patch: Partial<QuizForm>) => {
      setForm((prev) => ({ ...prev, ...patch }));
      setDirty(true);
      dirtyRef.current = true;
      onSaveStatusChange("unsaved");
      scheduleAutosave();
    },
    [onSaveStatusChange, scheduleAutosave]
  );

  useEffect(() => {
    setLoading(true);
    setDirty(false);
    dirtyRef.current = false;
    setEditing(null);
    editingRef.current = null;
    questionDraftDirtyRef.current = false;
    setView("questions");
    if (saveTimer.current) clearTimeout(saveTimer.current);

    const token = ++requestIdRef.current;
    void reload(token).finally(() => {
      if (token === requestIdRef.current) {
        setLoading(false);
        onSaveStatusChange("idle");
      }
    });

    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, [courseId, quizId, onSaveStatusChange, reload]);

  const saveQuestion = useCallback(async (): Promise<boolean> => {
    const draft = editingRef.current;
    if (!draft) return true;
    setQuestionBusy(true);
    setQuestionError(null);

    const result = await upsertQuizQuestionAction({
      courseId,
      quizId,
      questionId: draft.questionId,
      title: draft.title,
      questionText: draft.questionText,
      questionType: draft.questionType,
      defaultPoints: draft.defaultPoints,
      explanation: draft.explanation,
      options: draft.options.map((o, index) => ({
        answerText: o.answerText,
        isCorrect: o.isCorrect,
        sortOrder: index,
        feedback: o.feedback,
      })),
    });

    setQuestionBusy(false);
    if (!result.success) {
      setQuestionError(result.error);
      onSaveStatusChange("error");
      return false;
    }
    setEditing(null);
    editingRef.current = null;
    questionDraftDirtyRef.current = false;
    await reload(++requestIdRef.current);
    router.refresh();
    return true;
  }, [courseId, quizId, onSaveStatusChange, reload, router]);

  const flushAll = useCallback(async (): Promise<boolean> => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    if (dirtyRef.current) {
      const quizResult = await persist({ refresh: true });
      if (!quizResult.success) return false;
    }
    if (editingRef.current) {
      const questionOk = await saveQuestion();
      if (!questionOk) return false;
    }
    if (!dirtyRef.current && !questionDraftDirtyRef.current) {
      onSaveStatusChange("saved");
    }
    return true;
  }, [persist, saveQuestion, onSaveStatusChange]);

  useEffect(() => {
    if (!saveSignal || saveSignal <= 0) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    startTransition(() => {
      void flushAll();
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveSignal]);

  const flushAllRef = useRef(flushAll);
  flushAllRef.current = flushAll;

  useEffect(() => {
    if (!onRegisterFlush) return;
    onRegisterFlush({
      flush: async () => flushAllRef.current(),
      discardLocal: () => {
        if (saveTimer.current) clearTimeout(saveTimer.current);
        // Invalidate any in-flight reload so it cannot paint into a remounted editor.
        requestIdRef.current += 1;
        setEditing(null);
        editingRef.current = null;
        questionDraftDirtyRef.current = false;
        setDirty(false);
        dirtyRef.current = false;
        setQuestionError(null);
        setError(null);
        onSaveStatusChange("idle");
        // No fire-and-forget reload: remount key + useEffect load the next quiz.
      },
    });
    return () => onRegisterFlush(null);
  }, [onRegisterFlush, onSaveStatusChange]);

  async function removeQuestion(questionId: string) {
    if (!window.confirm("Remove this question from the quiz?")) return;
    setQuestionBusy(true);
    const result = await deleteQuizQuestionAction({ courseId, quizId, questionId });
    setQuestionBusy(false);
    if (!result.success) {
      setQuestionError(result.error);
      return;
    }
    if (editing?.questionId === questionId) {
      setEditing(null);
      editingRef.current = null;
      questionDraftDirtyRef.current = false;
      if (!dirtyRef.current) onSaveStatusChange("idle");
    }
    await reload(++requestIdRef.current);
    router.refresh();
  }

  async function moveQuestion(questionId: string, direction: "up" | "down") {
    setQuestionBusy(true);
    const result = await reorderQuizQuestionAction({ courseId, quizId, questionId, direction });
    setQuestionBusy(false);
    if (!result.success) {
      setQuestionError(result.error);
      return;
    }
    await reload(++requestIdRef.current);
  }

  if (loading) {
    return (
      <div className="space-y-4 rounded-sm border border-[var(--border)] bg-white p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
    );
  }

  const views: Array<{ id: QuizView; label: string }> = [
    { id: "questions", label: "Questions" },
    { id: "settings", label: "Settings" },
    { id: "preview", label: "Preview" },
  ];

  const questionList = (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={questionBusy}
          onClick={() => openQuestionDraft(emptyQuestionDraft("single_choice"))}
        >
          Add single choice
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={questionBusy}
          onClick={() => openQuestionDraft(emptyQuestionDraft("multiple_choice"))}
        >
          Add multiple choice
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={questionBusy}
          onClick={() => openQuestionDraft(emptyQuestionDraft("true_false"))}
        >
          Add true/false
        </Button>
      </div>

      {questions.length === 0 && !editing ? (
        <p className="text-sm text-slate-500">No questions yet. Add one to get started.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {questions.map((q, index) => {
            const isActive = editing?.questionId === q.id;
            const missing =
              isChoiceType(q.questionType) &&
              !hasValidChoiceAnswers(
                isActive && editing ? editing.questionType : q.questionType,
                isActive && editing ? editing.options : q.options
              );
            return (
              <li
                key={q.id}
                className={cn(
                  "flex flex-col gap-2 py-3",
                  isActive && "bg-brand-50/60"
                )}
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900">
                    {index + 1}. {q.questionText.slice(0, 120)}
                    {q.questionText.length > 120 ? "…" : ""}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {q.questionType} · {q.defaultPoints} pt
                    {q.options.length > 0 ? ` · ${q.options.length} options` : ""}
                    {q.wordpressQuestionId != null ? ` · LD #${q.wordpressQuestionId}` : ""}
                    {missing ? " · Missing answers" : ""}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-1">
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={questionBusy || index === 0}
                    onClick={() => void moveQuestion(q.id, "up")}
                  >
                    Up
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={questionBusy || index === questions.length - 1}
                    onClick={() => void moveQuestion(q.id, "down")}
                  >
                    Down
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={questionBusy}
                    onClick={() => openQuestionDraft(fromServerQuestion(q))}
                  >
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    disabled={questionBusy}
                    onClick={() => void removeQuestion(q.id)}
                  >
                    Remove
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  const questionEditor = editing ? (
    <div className="space-y-3 rounded-sm border border-[var(--border)] bg-slate-50 p-4">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-800">
          {editing.questionId ? "Edit question" : "New question"} ({editing.questionType})
        </p>
        <Button size="sm" variant="ghost" onClick={cancelQuestionDraft}>
          Cancel
        </Button>
      </div>
      <div>
        <Label>Question text</Label>
        <Textarea
          rows={3}
          value={editing.questionText}
          onChange={(e) =>
            patchEditing((prev) => ({ ...prev, questionText: e.target.value }))
          }
        />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label>Title (optional)</Label>
          <Input
            value={editing.title}
            onChange={(e) =>
              patchEditing((prev) => ({ ...prev, title: e.target.value }))
            }
          />
        </div>
        <div>
          <Label>Points</Label>
          <Input
            type="number"
            min={0}
            value={editing.defaultPoints}
            onChange={(e) =>
              patchEditing((prev) => ({
                ...prev,
                defaultPoints: Number(e.target.value) || 0,
              }))
            }
          />
        </div>
      </div>
      <div>
        <Label>Explanation (optional)</Label>
        <Textarea
          rows={2}
          value={editing.explanation}
          onChange={(e) =>
            patchEditing((prev) => ({ ...prev, explanation: e.target.value }))
          }
        />
      </div>

      {editing.questionType !== "essay" && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Options</Label>
            {editing.questionType !== "true_false" && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() =>
                  patchEditing((prev) => ({
                    ...prev,
                    options: [
                      ...prev.options,
                      {
                        key: crypto.randomUUID(),
                        answerText: "",
                        isCorrect: false,
                        feedback: "",
                      },
                    ],
                  }))
                }
              >
                Add option
              </Button>
            )}
          </div>
          {editing.options.map((opt, index) => (
            <div
              key={opt.key}
              className="flex flex-col gap-2 rounded border border-[var(--border)] bg-white p-3 sm:flex-row sm:items-start"
            >
              <label className="mt-2 flex items-center gap-2 text-xs text-slate-600">
                <input
                  type={
                    editing.questionType === "multiple_choice" ? "checkbox" : "radio"
                  }
                  name="correct-option"
                  checked={opt.isCorrect}
                  onChange={() =>
                    patchEditing((prev) => {
                      if (prev.questionType === "multiple_choice") {
                        return {
                          ...prev,
                          options: prev.options.map((o, i) =>
                            i === index ? { ...o, isCorrect: !o.isCorrect } : o
                          ),
                        };
                      }
                      return {
                        ...prev,
                        options: prev.options.map((o, i) => ({
                          ...o,
                          isCorrect: i === index,
                        })),
                      };
                    })
                  }
                />
                Correct
              </label>
              <Input
                className="flex-1"
                value={opt.answerText}
                disabled={editing.questionType === "true_false"}
                onChange={(e) =>
                  patchEditing((prev) => ({
                    ...prev,
                    options: prev.options.map((o, i) =>
                      i === index ? { ...o, answerText: e.target.value } : o
                    ),
                  }))
                }
              />
              {editing.questionType !== "true_false" && editing.options.length > 2 && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    patchEditing((prev) => ({
                      ...prev,
                      options: prev.options.filter((_, i) => i !== index),
                    }))
                  }
                >
                  Remove
                </Button>
              )}
            </div>
          ))}
        </div>
      )}

      <Button disabled={questionBusy} onClick={() => void saveQuestion()}>
        {questionBusy ? "Saving…" : "Save question"}
      </Button>
    </div>
  ) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-slate-900">
          {form.title.trim() || "Quiz editor"}
        </h2>
        <Button
          size="sm"
          variant="secondary"
          disabled={isSaving || !dirty}
          onClick={() => void persist({ refresh: true })}
        >
          {isSaving ? "Saving…" : "Save quiz"}
        </Button>
      </div>

      {error && (
        <p className="rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div
        className="flex gap-1 border-b border-[var(--border)]"
        role="tablist"
        aria-label="Quiz editor sections"
      >
        {views.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={view === tab.id}
            className={cn(
              "px-3 py-2 text-sm font-medium text-slate-600 hover:text-slate-900",
              view === tab.id && "border-b-2 border-brand-600 text-brand-800"
            )}
            onClick={() => setView(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {view === "questions" && (
        <div className="rounded-sm border border-[var(--border)] bg-white">
          <div className="sticky top-0 z-10 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[var(--border)] bg-white/95 px-4 py-3 text-sm text-slate-700 backdrop-blur">
            <span>
              <span className="font-semibold text-slate-900">{questionStats.totalPoints}</span>{" "}
              pts
            </span>
            <span>
              <span className="font-semibold text-slate-900">{questionStats.questionCount}</span>{" "}
              questions
            </span>
            <span
              className={
                questionStats.missingAnswers > 0 ? "font-medium text-amber-800" : undefined
              }
            >
              <span className="font-semibold">{questionStats.missingAnswers}</span> missing
              answers
            </span>
          </div>

          {questionError && (
            <p className="mx-4 mt-4 rounded-sm border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
              {questionError}
            </p>
          )}

          <div
            className={cn(
              "p-4",
              editing
                ? "flex flex-col gap-4 lg:grid lg:grid-cols-3 lg:gap-6"
                : "space-y-4"
            )}
          >
            {editing ? (
              <>
                <div className="order-1 lg:order-2 lg:col-span-2">{questionEditor}</div>
                <div className="order-2 lg:order-1 lg:col-span-1">{questionList}</div>
              </>
            ) : (
              questionList
            )}
          </div>
        </div>
      )}

      {view === "settings" && (
        <div className="rounded-sm border border-[var(--border)] bg-white p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="quiz-title">Title</Label>
              <Input
                id="quiz-title"
                value={form.title}
                onChange={(e) => patchForm({ title: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="quiz-slug">Slug</Label>
              <Input
                id="quiz-slug"
                value={form.slug}
                onChange={(e) => patchForm({ slug: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="quiz-status">Status</Label>
              <Select
                id="quiz-status"
                value={form.status}
                onChange={(e) =>
                  patchForm({ status: e.target.value as QuizForm["status"] })
                }
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label htmlFor="quiz-description">Description</Label>
              <Textarea
                id="quiz-description"
                rows={3}
                value={form.description}
                onChange={(e) => patchForm({ description: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="quiz-pass">Passing %</Label>
              <Input
                id="quiz-pass"
                type="number"
                min={0}
                max={100}
                value={form.passingPercentage}
                onChange={(e) =>
                  patchForm({ passingPercentage: Number(e.target.value) || 0 })
                }
              />
            </div>
            <div>
              <Label htmlFor="quiz-time">Time limit (seconds)</Label>
              <Input
                id="quiz-time"
                type="number"
                min={1}
                placeholder="No limit"
                value={form.timeLimitSeconds}
                onChange={(e) => patchForm({ timeLimitSeconds: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="quiz-attempts">Max attempts</Label>
              <Input
                id="quiz-attempts"
                type="number"
                min={1}
                placeholder="Unlimited"
                value={form.maxAttempts}
                onChange={(e) => patchForm({ maxAttempts: e.target.value })}
              />
            </div>
            <div className="flex flex-col justify-end gap-2 sm:col-span-2">
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.requireAllQuestions}
                  onChange={(e) => patchForm({ requireAllQuestions: e.target.checked })}
                />
                Require all questions
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.randomizeQuestions}
                  onChange={(e) => patchForm({ randomizeQuestions: e.target.checked })}
                />
                Randomize question order
              </label>
            </div>
            {wordpressQuizId != null && (
              <p className="sm:col-span-2 text-xs text-slate-400">
                LearnDash quiz ID: {wordpressQuizId}
              </p>
            )}
          </div>
        </div>
      )}

      {view === "preview" && (
        <div className="space-y-3 rounded-sm border border-[var(--border)] bg-white p-6">
          <p className="text-sm text-slate-600">
            Preview uses the last saved quiz on the course player. Unsaved edits are not shown.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href={`/courses/${courseId}/quizzes/${quizId}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--border)] px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              <Eye className="h-4 w-4" />
              Open quiz player
            </Link>
            <Link
              href={`/courses/${courseId}/preview`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-sm border border-[var(--border)] px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              Course preview
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
