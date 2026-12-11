import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { requireCourseBuilderAccess } from "@/features/courses/permissions";
import { GroupDetailsForm } from "@/components/groups/group-details-form";

export default async function AdminNewGroupPage() {
  await requireCourseBuilderAccess("admin");

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PortalPageHeader
        title="New group / bundle"
        description="Create the container first, then attach courses, members, and Stripe price."
        backHref="/admin/groups"
        backLabel="All groups"
      />
      <GroupDetailsForm mode={{ kind: "create" }} />
    </div>
  );
}
