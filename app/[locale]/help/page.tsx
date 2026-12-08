import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { PublicLayout } from "@/components/public/public-layout";
import { HelpFaqs } from "@/components/public/help-faqs";
import { PublicLinkButton } from "@/components/public/public-button";
import { getCurrentUser } from "@/lib/auth/permissions";
import { getRoleDashboardPath } from "@/lib/auth/redirects";

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: "Nav" });
  return { title: `${t("help")} | AIGS Online Education` };
}

export default async function HelpPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("Help");
  const user = await getCurrentUser();
  return (
    <PublicLayout
      dashboardHref={user ? getRoleDashboardPath(user.profile?.role) : undefined}
      mainClassName="flex-1 bg-[var(--surface-muted)]"
    >
      <div className="public-container max-w-6xl py-12 sm:py-16">
        <div className="mb-8 text-center">
          <p className="public-eyebrow">{t("eyebrow")}</p>
          <h1 className="mt-4 text-3xl font-bold sm:text-4xl">{t("title")}</h1>
          <p className="mt-4 text-[var(--text-secondary)]">
            {t("subtitle")}
          </p>
        </div>
        <HelpFaqs />
        <section className="mt-12 border-t border-[var(--border)] pt-10 text-center">
          <h2 className="text-2xl font-bold">t’t find what you’re looking for?</h2>
          <p className="mt-3 text-[var(--text-secondary)]">
            {user
              ? t("openTicketHint")
              : t("getInTouch")}
          </p>
          <PublicLinkButton href={user ? "/student/support" : "/contact"} className="mt-6">
            {user ? t("openSupportTicket") : t("contactUs")}
          </PublicLinkButton>
        </section>
      </div>
    </PublicLayout>
  );
}
