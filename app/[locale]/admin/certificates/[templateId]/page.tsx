import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/features/courses/permissions";
import {
  getCertificateTemplateById,
  listPublishedCoursesForSelect,
} from "@/features/certificates/queries";
import { CertificateTemplateForm } from "@/components/certificates/certificate-template-form";
import { CertificateCourseRulesEditor } from "@/components/certificates/certificate-course-rules-editor";

interface PageProps {
  params: { templateId: string };
}

export default async function AdminEditCertificatePage({ params }: PageProps) {
  await requireAdmin();
  const [template, courses] = await Promise.all([
    getCertificateTemplateById(params.templateId),
    listPublishedCoursesForSelect(),
  ]);
  if (!template) notFound();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PortalPageHeader
        title="Edit template"
        description={template.title}
        backHref="/admin/certificates"
        backLabel="All certificates"
      />
      <CertificateTemplateForm mode={{ kind: "edit", template }} />
      <CertificateCourseRulesEditor
        templateId={template.id}
        rules={template.rules}
        courses={courses}
      />
    </div>
  );
}
