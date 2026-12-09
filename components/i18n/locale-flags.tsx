import type { AppLocale } from "@/i18n/routing";

/** Inline SVG country flags — reliable on Windows (emoji flags often render as letters). */
export function LocaleFlag({
  locale,
  className,
}: {
  locale: AppLocale;
  className?: string;
}) {
  const props = {
    className,
    width: 22,
    height: 16,
    viewBox: "0 0 22 16",
    "aria-hidden": true as const,
    focusable: false as const,
  };

  switch (locale) {
    case "th":
      return (
        <svg {...props}>
          <rect width="22" height="16" fill="#A51931" />
          <rect y="2.7" width="22" height="10.6" fill="#F4F5F8" />
          <rect y="5.3" width="22" height="5.4" fill="#2D2A4A" />
        </svg>
      );
    case "zh":
      return (
        <svg {...props}>
          <rect width="22" height="16" fill="#DE2910" />
          <polygon
            fill="#FFDE00"
            points="4.2,2.4 4.9,4.5 7.1,4.5 5.35,5.85 6,8 4.2,6.7 2.4,8 3.05,5.85 1.3,4.5 3.5,4.5"
          />
          <circle cx="8.6" cy="2.6" r="0.55" fill="#FFDE00" />
          <circle cx="10" cy="4" r="0.55" fill="#FFDE00" />
          <circle cx="10" cy="6.2" r="0.55" fill="#FFDE00" />
          <circle cx="8.6" cy="7.6" r="0.55" fill="#FFDE00" />
        </svg>
      );
    case "en":
    default:
      // United Kingdom — English UI locale
      return (
        <svg {...props}>
          <rect width="22" height="16" fill="#012169" />
          <path d="M0,0 L22,16 M22,0 L0,16" stroke="#FFF" strokeWidth="3.2" />
          <path d="M0,0 L22,16 M22,0 L0,16" stroke="#C8102E" strokeWidth="1.6" />
          <path d="M11,0 V16 M0,8 H22" stroke="#FFF" strokeWidth="5.2" />
          <path d="M11,0 V16 M0,8 H22" stroke="#C8102E" strokeWidth="2.8" />
        </svg>
      );
  }
}
