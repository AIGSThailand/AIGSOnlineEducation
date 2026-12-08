import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/register-form";

function RegisterFormFallback() {
  return (
    <div className="space-y-4" aria-hidden>
      <div className="h-10 animate-pulse rounded-md bg-slate-100" />
      <div className="h-10 animate-pulse rounded-md bg-slate-100" />
      <div className="h-10 animate-pulse rounded-md bg-slate-100" />
    </div>
  );
}

export default function RegisterPage() {
  return (
    <div>
      <div className="mb-7">
        <h1 className="text-3xl font-bold leading-tight text-[var(--text-primary)]">
          Create your account
        </h1>
        <p className="mt-3 text-sm leading-6 text-[var(--text-secondary)]">
          Create an account to manage your courses and learning progress.
        </p>
      </div>

      <Suspense fallback={<RegisterFormFallback />}>
        <RegisterForm />
      </Suspense>
    </div>
  );
}
