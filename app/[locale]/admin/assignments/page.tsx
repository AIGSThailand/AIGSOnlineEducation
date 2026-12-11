import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { requireAdmin } from "@/features/courses/permissions";
import { listAdminAssignments } from "@/features/curriculum/admin-index";
import { CurriculumIndexList } from "@/components/admin/curriculum-index-list";

export default async function AdminAssignmentsPage() {
  await requireAdmin();
  const rows = await listAdminAssignments();

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Assignments"
        description="Lessons that are complete when the learner submits an assignment. Open one to edit it in the course builder."
      />
      <CurriculumIndexList
        title="Assignments"
        rows={rows}
        empty="No lessons use assignment submission yet. In a lesson’s learning settings, set completion to Assignment submit."
      />
    </div>
  );
}
