export function StudentExamResultsPanel() {
  return (
    <div className="rounded-sm border border-[var(--border)] bg-white px-4 py-10 text-center">
      <p className="text-sm font-medium text-slate-900">Formal exam results</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
        Formal exam results are managed separately from online quizzes. Online quiz scores appear
        under Quiz Attempts; classroom exams and attendance are not recorded here.
      </p>
    </div>
  );
}
