import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { requireAdmin } from "@/features/courses/permissions";
import { CertificateTemplateForm } from "@/components/certificates/certificate-template-form";

export default async function AdminNewCertificatePage() {
  await requireAdmin();

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PortalPageHeader
        title="New template"
        description="Create a template, then attach one or more courses that award it."
        backHref="/admin/certificates"
        backLabel="All certificates"
      />
      <CertificateTemplateForm mode={{ kind: "create" }} />
    </div>
  );
}
