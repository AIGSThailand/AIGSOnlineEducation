"use client";

import { useState, useTransition } from "react";
import { signInWithGoogleAction } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

type Props = {
  /** Optional post-login path (e.g. /student/courses). */
  next?: string | null;
  className?: string;
};

export function GoogleSignInButton({ next, className }: Props) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    setError(null);
    startTransition(async () => {
      try {
        const formData = new FormData();
        if (next) formData.set("next", next);
        const result = await signInWithGoogleAction(formData);
        // redirect() succeeds without returning; failures return here
        if (result && !result.success) {
          setError(result.error);
        }
      } catch (e) {
        // Next.js redirect() throws a special error — ignore it
        const digest = e && typeof e === "object" && "digest" in e ? String((e as { digest: unknown }).digest) : "";
        if (digest.startsWith("NEXT_REDIRECT")) return;
        setError(e instanceof Error ? e.message : "Google sign-in failed.");
      }
    });
  }

  return (
    <div className={className}>
      {error ? (
        <Alert variant="error" title="Google sign-in failed" className="mb-3">
          {error}
        </Alert>
      ) : null}
      <Button
        type="button"
        variant="outline"
        className="w-full"
        isLoading={isPending}
        onClick={handleClick}
      >
        Continue with Google
      </Button>
    </div>
  );
}
