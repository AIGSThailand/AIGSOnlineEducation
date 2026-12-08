import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { PublicLayout } from "@/components/public/public-layout";
import { PublicLinkButton, publicButtonClassName } from "@/components/public/public-button";
import { CreateTicketForm } from "@/components/support/create-ticket-form";
import { getCurrentUser } from "@/lib/auth/permissions";
import { getRoleDashboardPath } from "@/lib/auth/redirects";

export async function generateMetadata({
  params,
}: {
  params: { locale: string };
}): Promise<Metadata> {
  const t = await getTranslations({ locale: params.locale, namespace: "Contact" });
  return { title: `${t("title")} | AIGS Online Education` };
}

export default async function ContactPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale);
  const t = await getTranslations("Contact");
  const tNav = await getTranslations("Nav");
  const user = await getCurrentUser();
  return (
    <PublicLayout
      dashboardHref={user ? getRoleDashboardPath(user.profile?.role) : undefined}
      mainClassName="flex-1 bg-[var(--surface-muted)]"
    >
      <div className="public-container max-w-6xl py-10 sm:py-14">
        <nav aria-label="Breadcrumb" className="mb-8 text-sm">
          <Link href="/help" className="text-brand-700 hover:underline">
            {tNav("help")}
          </Link>
          <span className="mx-3" aria-hidden>
            /
          </span>
          <span>{t("title")}</span>
        </nav>
        <h1 className="text-3xl font-bold sm:text-4xl">{t("title")}</h1>
        <p className="mt-4 max-w-2xl leading-7 text-[var(--text-secondary)]">
          {t("subtitle")}
        </p>
        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_1.6fr]">
          <aside className="space-y-8">
            <section>
              <h2 className="text-xl font-bold">{t("findAnswer")}</h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {t("findAnswerBody")}
              </p>
              <PublicLinkButton href="/help" variant="tertiary" className="mt-3">
                {t("browseHelp")}
              </PublicLinkButton>
            </section>
            <section className="border-t border-[var(--border)] pt-6">
              <h2 className="text-xl font-bold">{t("contactAigs")}</h2>
              <address className="mt-3 space-y-3 text-sm not-italic leading-6 text-[var(--text-secondary)]">
                <p>
                  Jewelry Trade Center (48th Floor), 919/539 Silom Road, Bangrak, Bangkok 10500,
                  Thailand
                </p>
                <p>
                  Phone:{" "}
                  <a className="font-bold text-brand-700 underline underline-offset-4" href="tel:+6622674315">
                    +66 (0) 2267 4315
                  </a>
                </p>
                <p>
                  Mobile:{" "}
                  <a className="font-bold text-brand-700 underline underline-offset-4" href="tel:+66844397577">
                    +66 (0) 84 439 7577
                  </a>
                </p>
                <p>
                  Email:{" "}
                  <a
                    className="break-all font-bold text-brand-700 underline underline-offset-4"
                    href="mailto:registrar@aigsthailand.com"
                  >
                    registrar@aigsthailand.com
                  </a>
                </p>
              </address>
            </section>
            <section className="border-t border-[var(--border)] pt-6">
              <h2 className="text-lg font-bold">{t("whatToInclude")}</h2>
              <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                {t("whatToIncludeBody")}
              </p>
            </section>
          </aside>
          <section className="auth-pages rounded-sm border border-[var(--border)] bg-white p-6 sm:p-8">
            <h2 className="text-2xl font-bold">{t("submitRequest")}</h2>
            {user ? (
              <>
                <p className="mb-6 mt-3 text-sm leading-6 text-[var(--text-secondary)]">
                  {t("signedInHint")}
                </p>
                <CreateTicketForm plain />
                <PublicLinkButton href="/student/support" variant="tertiary" className="mt-5">
                  {t("goToSupport")}
                </PublicLinkButton>
              </>
            ) : (
              <>
                <p className="mt-4 text-sm leading-7 text-[var(--text-secondary)]">
                  Sign in to submit a support ticket and track replies from your account. If you
                  need help signing in or have a question before enrolling, email us directly.
                </p>
                <PublicLinkButton href="/login?redirect=/contact" className="mt-6 w-full">
                  {t("signInToSubmit")}
                </PublicLinkButton>
                <a
                  href="mailto:registrar@aigsthailand.com"
                  className={publicButtonClassName("secondary", "mt-3 w-full")}
                >
                  {t("emailInstead")}
                </a>
                <p className="mt-4 text-xs leading-6 text-[var(--text-secondary)]">
                  The email link opens your email app. Send your message there to contact the team.
                </p>
                <Link
                  href="/forgot-password"
                  className="mt-4 inline-flex min-h-11 items-center text-sm font-bold text-brand-700 underline"
                >
                  Need to reset your password?
                </Link>
              </>
            )}
          </section>
        </div>
      </div>
    </PublicLayout>
  );
}
