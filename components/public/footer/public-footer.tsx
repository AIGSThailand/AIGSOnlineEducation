"use client";

import type { SVGProps } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BrandLogo } from "@/components/public/brand-logo";

function SocialIcon({ children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" {...props}>
      {children}
    </svg>
  );
}

function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <SocialIcon {...props}>
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </SocialIcon>
  );
}

function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <SocialIcon {...props}>
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 1 0 0 12.324 6.162 6.162 0 0 0 0-12.324zM12 16a4 4 0 1 1 0-8 4 4 0 0 1 0 8zm6.406-11.845a1.44 1.44 0 1 0 0 2.881 1.44 1.44 0 0 0 0-2.881z" />
    </SocialIcon>
  );
}

function XIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <SocialIcon {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </SocialIcon>
  );
}

function LinkedInIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <SocialIcon {...props}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452z" />
    </SocialIcon>
  );
}

const SOCIAL = [
  {
    href: "https://www.facebook.com/Asian-Institute-of-Gemological-Sciences-184088870683",
    label: "Facebook",
    icon: FacebookIcon,
  },
  { href: "https://www.instagram.com/aigsthailand/", label: "Instagram", icon: InstagramIcon },
  { href: "https://twitter.com/aigsthailand", label: "X", icon: XIcon },
  { href: "https://www.linkedin.com/company/aigs-thailand", label: "LinkedIn", icon: LinkedInIcon },
] as const;

export function PublicFooter() {
  const t = useTranslations("Nav");
  const tPublic = useTranslations("Public");
  const tContact = useTranslations("Contact");
  const year = new Date().getUTCFullYear();

  const explore = [
    { href: "/courses" as const, label: t("courses") },
    { href: "/#about-aigs" as const, label: t("about") },
    { href: "/help" as const, label: t("help") },
    { href: "/contact" as const, label: t("contact") },
  ];

  const account = [
    { href: "/login" as const, label: t("signIn") },
    { href: "/register" as const, label: t("createAccount") },
  ];

  return (
    <footer className="border-t border-white/10 bg-[var(--brand-chrome)] text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-12 sm:px-8 sm:py-16 md:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <BrandLogo variant="white" />
          <p className="mt-4 max-w-xs text-sm leading-6 text-white/75">{tPublic("footerBlurb")}</p>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
            {t("explore")}
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            {explore.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-white/80 hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
            {t("account")}
          </p>
          <ul className="mt-4 space-y-2 text-sm">
            {account.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-white/80 hover:text-white">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--accent-gold)]">
            {tContact("contactAigs")}
          </p>
          <address className="mt-4 space-y-2 text-sm not-italic leading-6 text-white/80">
            <p>
              Jewelry Trade Center (48th Floor), 919/539 Silom Road, Bangrak, Bangkok 10500,
              Thailand
            </p>
            <p>
              Phone:{" "}
              <a className="hover:text-white" href="tel:+6622674315">
                +66 (0) 2267 4315
              </a>
            </p>
            <p>
              Mobile:{" "}
              <a className="hover:text-white" href="tel:+66844397577">
                +66 (0) 84 439 7577
              </a>
            </p>
            <p>
              Email:{" "}
              <a className="hover:text-white" href="mailto:registrar@aigsthailand.com">
                registrar@aigsthailand.com
              </a>
            </p>
          </address>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-5 text-xs text-white/60 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p>{tPublic("copyright", { year })}</p>
          <nav aria-label="Social media">
            <ul className="flex items-center gap-1">
              {SOCIAL.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    aria-label={item.label}
                    className="inline-flex size-8 items-center justify-center text-white/70 hover:text-white"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <item.icon className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
