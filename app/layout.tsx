import type { ReactNode } from "react";
import "./globals.css";

/**
 * Root layout is a pass-through so `[locale]/layout` can own `<html lang>` and fonts.
 * Required by next-intl App Router setup on Next.js 14+.
 */
export default function RootLayout({ children }: { children: ReactNode }) {
  return children;
}
