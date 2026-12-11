import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { requireAdmin } from "@/features/courses/permissions";
import { AnnouncementForm } from "@/components/announcements/announcement-form";

export default async function AdminNewAnnouncementPage() {
  await requireAdmin();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PortalPageHeader
        title="New announcement"
        description="Draft or publish a platform-wide message."
        backHref="/admin/announcements"
        backLabel="All announcements"
      />
      <AnnouncementForm mode={{ kind: "create" }} />
    </div>
  );
}
