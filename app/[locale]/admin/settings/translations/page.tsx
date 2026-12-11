import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { requireAdmin } from "@/features/courses/permissions";
import { getTranslationEditorData, listEditableLocales } from "@/features/i18n/queries";
import { TranslationEditor } from "@/components/i18n/translation-editor";
import { isAppLocale, type AppLocale } from "@/i18n/routing";

export default async function AdminTranslationsPage({
  searchParams,
}: {
  searchParams?: { locale?: string };
}) {
  await requireAdmin();

  const requested = searchParams?.locale;
  const locale: AppLocale = requested && isAppLocale(requested) ? requested : "en";
  const locales = listEditableLocales();
  const data = await getTranslationEditorData(locale);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PortalPageHeader
        title="Translations"
        description="Edit UI chrome strings for English, Thai, and Chinese. Admins only. Course lesson content is not included."
        backHref="/admin/settings"
        backLabel="Platform settings"
      />

      <TranslationEditor
        key={locale}
        locale={locale}
        locales={locales}
        rows={data.effective}
        hasOverrides={data.hasOverrides}
      />
    </div>
  );
}
