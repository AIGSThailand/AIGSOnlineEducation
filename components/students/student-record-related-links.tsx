import { Link } from "@/i18n/navigation";
import type { StudentRecordRelatedCounts } from "@/features/students/queries";

export function StudentRecordRelatedLinks({
  userId,
  counts,
  basePath,
}: {
  userId: string;
  counts: StudentRecordRelatedCounts;
  basePath: string;
}) {
  const items = [
    { tab: "orders", label: "Orders", count: counts.orders },
    { tab: "certificates", label: "Certificates", count: counts.certificates },
    { tab: "support", label: "Support", count: counts.supportTickets },
  ] as const;

  return (
    <div className="flex flex-wrap gap-3 rounded-sm border border-[var(--border)] bg-slate-50 px-4 py-3 text-sm">
      <span className="font-medium text-slate-700">Related</span>
      {items.map((item) => (
        <Link
          key={item.tab}
          href={`${basePath}/${userId}?tab=${item.tab}`}
          className="text-brand-700 hover:text-brand-800"
        >
          {item.label} ({item.count})
        </Link>
      ))}
    </div>
  );
}
