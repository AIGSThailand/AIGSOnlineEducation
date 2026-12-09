import Link from "next/link";

const TABS = [
  { id: "courses", label: "Courses" },
  { id: "quizzes", label: "Quiz Attempts" },
  { id: "exams", label: "Exam Results" },
] as const;

export type StudentRecordTab = (typeof TABS)[number]["id"];

export function parseStudentRecordTab(raw: string | undefined): StudentRecordTab {
  if (raw === "quizzes" || raw === "exams" || raw === "courses") return raw;
  return "courses";
}

export function StudentRecordTabs({
  userId,
  active,
  basePath,
}: {
  userId: string;
  active: StudentRecordTab;
  /** e.g. /admin/students or /instructor/students/record */
  basePath: string;
}) {
  return (
    <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-0">
      {TABS.map((tab) => {
        const href =
          tab.id === "courses"
            ? `${basePath}/${userId}`
            : `${basePath}/${userId}?tab=${tab.id}`;
        const isActive = active === tab.id;
        return (
          <Link
            key={tab.id}
            href={href}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              isActive
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
