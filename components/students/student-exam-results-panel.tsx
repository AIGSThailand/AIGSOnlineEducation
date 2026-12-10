export function StudentExamResultsPanel() {
  return (
    <div className="rounded-sm border border-dashed border-[var(--border-strong)] bg-slate-50 px-4 py-10 text-center">
      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Coming soon</p>
      <p className="mt-2 text-sm font-medium text-slate-900">Formal exam results</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-slate-500">
        Formal exam results are managed separately from online quizzes. Online quiz scores appear
        under Quiz Attempts; classroom exams and attendance are not recorded in this LMS yet.
      </p>
    </div>
  );
}
