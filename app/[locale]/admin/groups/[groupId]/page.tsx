import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { PublicLinkButton } from "@/components/public/public-button";
import { notFound } from "next/navigation";
import { requireCourseBuilderAccess } from "@/features/courses/permissions";
import { getGroupDetail, listPublishedCoursesForGroupPicker } from "@/features/groups/queries";
import { GroupDetailsForm } from "@/components/groups/group-details-form";
import { GroupCoursesEditor } from "@/components/groups/group-courses-editor";
import { GroupMembersEditor } from "@/components/groups/group-members-editor";

interface PageProps {
  params: { groupId: string };
}

export default async function AdminEditGroupPage({ params }: PageProps) {
  await requireCourseBuilderAccess("admin");
  const [group, allCourses] = await Promise.all([
    getGroupDetail(params.groupId),
    listPublishedCoursesForGroupPicker(),
  ]);

  if (!group) notFound();

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title={group.name}
        description="Manage courses, members, and Stripe bundle pricing"
        backHref="/admin/groups"
        backLabel="All groups"
        actions={
          group.status === "active" ? (
            <PublicLinkButton href={`/bundles/${group.id}`} target="_blank" variant="secondary">
              View public bundle
            </PublicLinkButton>
          ) : null
        }
      />

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <GroupDetailsForm mode={{ kind: "edit", group }} />
        <GroupCoursesEditor groupId={group.id} selected={group.courses} allCourses={allCourses} />
      </div>

      <GroupMembersEditor groupId={group.id} members={group.members} />
    </div>
  );
}
