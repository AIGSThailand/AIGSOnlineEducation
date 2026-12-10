import { Link } from "@/i18n/navigation";

const TABS = [
  { id: "courses", label: "Courses" },
  { id: "quizzes", label: "Quiz Attempts" },
  { id: "exams", label: "Exam Results", badge: "Soon" },
  { id: "orders", label: "Orders", staff: "orders" as const },
  { id: "certificates", label: "Certificates" },
  { id: "support", label: "Support", staff: "records" as const },
] as const;

export type StudentRecordTab = (typeof TABS)[number]["id"];

export type StudentRecordStaffTabs = {
  /** Admin (and reception if ever on this page): Orders tab */
  orders?: boolean;
  /** Admin / registrar: Support tab */
  records?: boolean;
};

export function parseStudentRecordTab(
  raw: string | undefined,
  staff?: StudentRecordStaffTabs
): StudentRecordTab {
  if (raw === "quizzes" || raw === "exams" || raw === "courses" || raw === "certificates") {
    return raw;
  }
  if (raw === "orders" && staff?.orders) return raw;
  if (raw === "support" && staff?.records) return raw;
  return "courses";
}

export function StudentRecordTabs({
  userId,
  active,
  basePath,
  staffTabs,
}: {
  userId: string;
  active: StudentRecordTab;
  /** e.g. /admin/students or /instructor/students/record */
  basePath: string;
  staffTabs?: StudentRecordStaffTabs;
}) {
  const tabs = TABS.filter((tab) => {
    if (!("staff" in tab) || !tab.staff) return true;
    if (tab.staff === "orders") return !!staffTabs?.orders;
    if (tab.staff === "records") return !!staffTabs?.records;
    return false;
  });

  return (
    <div className="flex flex-wrap gap-2 border-b border-[var(--border)] pb-0">
      {tabs.map((tab) => {
        const href =
          tab.id === "courses"
            ? `${basePath}/${userId}`
            : `${basePath}/${userId}?tab=${tab.id}`;
        const isActive = active === tab.id;
        const badge = "badge" in tab ? tab.badge : null;
        return (
          <Link
            key={tab.id}
            href={href}
            className={`-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium ${
              isActive
                ? "border-brand-600 text-brand-700"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            {tab.label}
            {badge ? (
              <span className="rounded-sm bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                {badge}
              </span>
            ) : null}
          </Link>
        );
      })}
    </div>
  );
}
