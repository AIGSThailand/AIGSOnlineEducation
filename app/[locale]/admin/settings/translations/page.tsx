import Link from "next/link";
import { requireAdmin } from "@/features/courses/permissions";
import {
  getTranslationEditorData,
  listEditableLocales,
} from "@/features/i18n/queries";
import { TranslationEditor } from "@/components/i18n/translation-editor";
import { isAppLocale, type AppLocale } from "@/i18n/routing";

export default async function AdminTranslationsPage({
  searchParams,
}: {
  searchParams?: { locale?: string };
}) {
  await requireAdmin();

  const requested = searchParams?.locale;
  const locale: AppLocale =
    requested && isAppLocale(requested) ? requested : "en";
  const locales = listEditableLocales();
  const data = await getTranslationEditorData(locale);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <p className="mb-2 text-sm">
          <Link href="/admin/settings" className="font-medium text-brand-700 hover:underline">
            ← Platform settings
          </Link>
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Translations</h1>
        <p className="text-sm text-slate-500">
          Edit UI chrome strings for English, Thai, and Chinese. Admins only. Course lesson content
          is not included.
        </p>
      </div>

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
