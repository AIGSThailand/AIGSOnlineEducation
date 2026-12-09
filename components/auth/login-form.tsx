"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { loginAction } from "@/lib/auth/actions";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert } from "@/components/ui/alert";

export function LoginForm() {
  const t = useTranslations("Auth");
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectParam = searchParams.get("redirect");
  const errorParam = searchParams.get("error");
  const registeredParam = searchParams.get("registered");
  const alreadyParam = searchParams.get("already");
  const emailParam = searchParams.get("email") || "";
  const registerHref = redirectParam
    ? `/register?redirect=${encodeURIComponent(redirectParam)}`
    : "/register";

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(
    errorParam === "unauthorized" ? "You do not have permission to access that area." : null
  );
  const infoMessage =
    alreadyParam === "1"
      ? "An account with that email already exists. Please sign in."
      : registeredParam === "1"
        ? "Account created. Sign in with your email and password. If email confirmation is required, confirm first."
        : null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsLoading(true);
    setErrorMessage(null);

    const formData = new FormData(event.currentTarget);
    const result = await loginAction(formData);

    if (!result.success) {
      setErrorMessage(result.error);
      setIsLoading(false);
      return;
    }

    const destination = redirectParam || result.redirectUrl || "/student/dashboard";
    router.push(destination);
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">{t("signInTitle")}</h1>

      {infoMessage && (
        <Alert variant="info" title={alreadyParam === "1" ? "Account exists" : "Welcome"}>
          {infoMessage}
        </Alert>
      )}

      {errorMessage && (
        <Alert variant="error" title="Sign In Failed">
          {errorMessage}
        </Alert>
      )}

      <GoogleSignInButton next={redirectParam} />

      <div className="flex items-center gap-3">
        <div className="h-px flex-1 bg-[var(--border)]" />
        <span className="text-xs uppercase tracking-wide text-[var(--text-secondary)]">or email</span>
        <div className="h-px flex-1 bg-[var(--border)]" />
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <Label htmlFor="email" required>
            {t("email")}
          </Label>
          <Input
            id="email"
            name="email"
            type="email"
            placeholder="name@example.com"
            autoComplete="email"
            defaultValue={emailParam}
            required
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor="password" required className="mb-0">
              {t("password")}
            </Label>
            <Link
              href="/forgot-password"
              className="text-xs text-brand-600 hover:text-brand-500 dark:text-brand-400"
            >
              {t("forgotPassword")}
            </Link>
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            required
          />
        </div>

        <Button type="submit" className="w-full" isLoading={isLoading}>
          {t("signInTitle")}
        </Button>
      </form>

      <p className="border-t border-[var(--border)] pt-6 text-sm leading-6 text-[var(--text-secondary)]">
        {t("noAccount")}{" "}
        <Link
          href={registerHref}
          className="font-bold text-brand-700 underline underline-offset-4 hover:text-brand-800"
        >
          {t("signUp")}
        </Link>
      </p>
    </div>
  );
}
