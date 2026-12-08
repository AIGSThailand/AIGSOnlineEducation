"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";

/**
 * Mobile OAuth bridge.
 * Expo `openAuthSessionAsync` should intercept this URL (with ?code=) and
 * return control to the app. If the tab stays open, offer deep-link fallbacks.
 */
function MobileAuthBridgeInner() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState("Returning to the AIGS app…");

  const querySuffix = useMemo(() => {
    const params = new URLSearchParams();
    searchParams.forEach((value, key) => {
      if (key === "return") return;
      params.set(key, value);
    });
    const qs = params.toString();
    const hash = typeof window !== "undefined" ? window.location.hash : "";
    return `${qs ? `?${qs}` : ""}${hash}`;
  }, [searchParams]);

  const deepLinks = useMemo(() => {
    const returnTo = searchParams.get("return");
    const links: string[] = [];
    if (returnTo && /^(aigs|exp):\/\//i.test(returnTo)) {
      try {
        const url = new URL(returnTo);
        searchParams.forEach((value, key) => {
          if (key === "return") return;
          url.searchParams.set(key, value);
        });
        links.push(
          typeof window !== "undefined" && window.location.hash.length > 1
            ? `${url.toString()}${window.location.hash}`
            : url.toString()
        );
      } catch {
        // ignore bad return
      }
    }
    // Fallbacks when return= was omitted from redirectTo
    links.push(`aigs://auth/callback${querySuffix}`);
    links.push(`exp://127.0.0.1:8081/--/auth/callback${querySuffix}`);
    return Array.from(new Set(links));
  }, [searchParams, querySuffix]);

  useEffect(() => {
    const primary = deepLinks[0];
    if (!primary) {
      setStatus("Signed in. Close this tab and return to the AIGS student app.");
      return;
    }
    setStatus("Opening the app…");
    const timer = window.setTimeout(() => {
      window.location.href = primary;
    }, 300);
    return () => window.clearTimeout(timer);
  }, [deepLinks]);

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 px-6 text-center">
      <h1 className="text-xl font-semibold text-slate-900">AIGS Student</h1>
      <p className="text-sm text-slate-600">{status}</p>
      <p className="text-xs text-slate-500">
        If you stay on this page, the app should still finish login when the browser closes.
      </p>
      {deepLinks.map((href) => (
        <a key={href} href={href} className="text-sm font-medium text-brand-700 underline">
          Open app
        </a>
      ))}
    </main>
  );
}

export default function MobileAuthBridgePage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-[60vh] max-w-md items-center justify-center px-6 text-sm text-slate-600">
          Returning to the AIGS app…
        </main>
      }
    >
      <MobileAuthBridgeInner />
    </Suspense>
  );
}
