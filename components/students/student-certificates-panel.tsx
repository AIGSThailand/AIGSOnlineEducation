import { Link } from "@/i18n/navigation";
import { formatDate } from "@/lib/utils";
import type { EarnedCertificateListItem } from "@/features/certificates/types";

export function StudentCertificatesPanel({
  certificates,
  detailBasePath = "/admin/certificates/earned",
}: {
  certificates: EarnedCertificateListItem[];
  /** Admin earned detail, or omit to link public verify */
  detailBasePath?: string | null;
}) {
  if (certificates.length === 0) {
    return (
      <p className="rounded-sm border border-[var(--border)] bg-white px-4 py-8 text-center text-sm text-slate-500">
        No earned certificates for this student.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto rounded-sm border border-[var(--border)] bg-white">
      <table className="w-full text-left text-sm text-slate-700">
        <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
          <tr>
            <th className="px-4 py-3">Course</th>
            <th className="px-4 py-3">Template</th>
            <th className="px-4 py-3">Earned</th>
            <th className="px-4 py-3">Code</th>
            <th className="px-4 py-3" />
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {certificates.map((cert) => (
            <tr key={cert.id} className="hover:bg-slate-50/50">
              <td className="px-4 py-3 font-medium text-slate-900">
                {cert.courseTitle || "—"}
              </td>
              <td className="px-4 py-3">{cert.templateTitle}</td>
              <td className="px-4 py-3 text-slate-500">{formatDate(cert.earnedAt)}</td>
              <td className="px-4 py-3 font-mono text-xs">{cert.verificationCode}</td>
              <td className="px-4 py-3 text-right">
                <Link
                  href={
                    detailBasePath
                      ? `${detailBasePath}/${cert.id}`
                      : `/verify/${cert.verificationCode}`
                  }
                  className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  {detailBasePath ? "Open" : "Verify"}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
