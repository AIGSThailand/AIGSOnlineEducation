import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/features/courses/permissions";
import { getAnnouncementById } from "@/features/announcements/queries";
import { AnnouncementForm } from "@/components/announcements/announcement-form";

interface PageProps {
  params: { announcementId: string };
}

export default async function AdminEditAnnouncementPage({ params }: PageProps) {
  await requireAdmin();
  const item = await getAnnouncementById(params.announcementId);
  if (!item) notFound();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PortalPageHeader
        title="Edit announcement"
        description={item.title}
        backHref="/admin/announcements"
        backLabel="All announcements"
      />
      <AnnouncementForm mode={{ kind: "edit", announcement: item }} />
    </div>
  );
}
