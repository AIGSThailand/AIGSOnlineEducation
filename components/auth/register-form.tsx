"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { registerAction } from "@/lib/auth/actions";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export function RegisterForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const loginHref = redirectParam
    ? `/login?redirect=${encodeURIComponent(redirectParam)}`
    : "/login";

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);
    setSuccessMessage(null);

    try {
      const formData = new FormData(event.currentTarget);
      if (redirectParam) formData.set("next", redirectParam);
      const result = await registerAction(formData);

      if (!result.success) {
        setErrorMessage(result.error);
        setIsLoading(false);
        if (result.redirectUrl?.includes("/login")) {
          window.setTimeout(() => {
            router.push(result.redirectUrl!);
            router.refresh();
          }, 1200);
        }
        return;
      }

      if (result.message) {
        setSuccessMessage(result.message);
        setIsLoading(false);
        if (result.redirectUrl) {
          window.setTimeout(() => {
            router.push(result.redirectUrl!);
            router.refresh();
          }, 1500);
        }
        return;
      }

      if (result.redirectUrl) {
        router.push(result.redirectUrl);
        router.refresh();
        return;
      }

      setErrorMessage("Registration completed, but no redirect was provided. Please sign in.");
      setIsLoading(false);
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : "Registration failed. Please try again.");
      setIsLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t("signUpTitle")}</h1>

      {errorMessage && (
        <Alert variant="error" title="Registration Error">
          {errorMessage}{" "}
          <Link href={loginHref} className="font-semibold underline">
            {t("signInTitle")}
          </Link>
        </Alert>
      )}

      {successMessage && (
        <Alert variant="success" title="Account Created">
          {successMessage} Redirecting…
        </Alert>
      )}

      <GoogleSignInButton next={redirectParam} />

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-[var(--border)]" />
        <span className="text-xs uppercase tracking-wide text-[var(--text-secondary)]">or email</span>
        <div className="h-px flex-1 bg-[var(--border)]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {redirectParam ? <input type="hidden" name="next" value={redirectParam} /> : null}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label htmlFor="firstName" required>
              {t("firstName")}
            </Label>
            <Input id="firstName" name="firstName" placeholder="Jane" required />
          </div>
          <div>
            <Label htmlFor="lastName" required>
              {t("lastName")}
            </Label>
            <Input id="lastName" name="lastName" placeholder="Doe" required />
          </div>
        </div>

        <div>
          <Label htmlFor="email" required>
            {t("email")}
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="jane.doe@example.com"
            autoComplete="email"
            required
          />
        </div>

        <div>
          <Label htmlFor="password" required>
            {t("password")}
          </Label>
          <Input
            id="password"
            name="password"
            type="password"
            placeholder="Minimum 8 characters"
            autoComplete="new-password"
            required
          />
        </div>

        <Button type="submit" className="w-full" isLoading={isLoading}>
          {t("signUpTitle")}
        </Button>
      </form>

      <p className="border-t border-[var(--border)] pt-6 text-sm leading-6 text-[var(--text-secondary)]">
        {t("haveAccount")}{" "}
        <Link
          href={loginHref}
          className="font-bold text-brand-700 underline underline-offset-4 hover:text-brand-800"
        >
          {t("signInTitle")}
        </Link>
      </p>
    </div>
  );
}
