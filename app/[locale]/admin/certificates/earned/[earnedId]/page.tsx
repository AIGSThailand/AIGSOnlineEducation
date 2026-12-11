import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { PublicLinkButton, publicButtonClassName } from "@/components/public/public-button";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/features/courses/permissions";
import { getEarnedCertificateById } from "@/features/certificates/queries";
import { CertificateDetailView } from "@/components/certificates/certificate-detail-view";
import { RegenerateCertificateButton } from "@/components/certificates/regenerate-certificate-button";

interface PageProps {
  params: { earnedId: string };
}

export default async function AdminEarnedCertificatePage({ params }: PageProps) {
  await requireAdmin();
  const item = await getEarnedCertificateById(params.earnedId);
  if (!item) notFound();

  const studentName = item.studentName || item.studentEmail || "Student";
  const courseTitle = item.courseTitle || item.templateTitle;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PortalPageHeader
        title={item.templateTitle}
        backHref="/admin/certificates"
        backLabel="Certificates"
        description={
          <>
            <p>
              {studentName}
              {item.studentEmail ? ` · ${item.studentEmail}` : ""} · {courseTitle} ·{" "}
              {new Date(item.earnedAt).toLocaleDateString()}
            </p>
            <p className="mt-1 font-mono text-xs text-slate-400">{item.verificationCode}</p>
          </>
        }
        actions={
          <>
            {item.pdfUrl && (
              <a
                href={item.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={publicButtonClassName("secondary")}
              >
                Download PDF
              </a>
            )}
            <PublicLinkButton href={`/verify/${item.verificationCode}`} variant="secondary">
              Public verify
            </PublicLinkButton>
            <RegenerateCertificateButton earnedId={item.id} />
          </>
        }
      />

      <CertificateDetailView
        pdfUrl={item.pdfUrl}
        studentName={studentName}
        courseTitle={courseTitle}
        earnedAt={item.earnedAt}
        verificationCode={item.verificationCode}
        templateData={item.templateData}
      />
    </div>
  );
}
