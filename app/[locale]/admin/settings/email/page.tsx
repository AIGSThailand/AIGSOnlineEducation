import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { requireAdmin } from "@/features/courses/permissions";
import { mailosaurCaptureHint } from "@/features/email/mailosaur";
import { getEmailAdminView } from "@/features/email/queries";
import { EmailSettingsPanel } from "@/components/admin/email-settings-panel";
import { resolveAppEnv } from "@/lib/env/resolve-app-env";

export default async function AdminEmailSettingsPage() {
  await requireAdmin();
  const view = await getEmailAdminView();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PortalPageHeader
        title="Email"
        description="Transactional SMTP and templates for this environment. Sign-in, invite, and password reset mail stay on Supabase."
        backHref="/admin/settings"
        backLabel="Platform settings"
      />
      <EmailSettingsPanel
        smtp={view.smtp}
        templates={view.templates}
        logs={view.logs}
        loadError={view.loadError}
        mailosaur={mailosaurCaptureHint(resolveAppEnv(), process.env.MAILOSAUR_SERVER_ID)}
      />
    </div>
  );
}
