"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FcGoogle } from "react-icons/fc";
import type { Locale } from "@/lib/dictionaries";
import {
  authenticateWithGoogle,
  completeLoginSession,
} from "@/lib/auth/api-login";
import { setClientLoggedIn } from "@/lib/auth/client-session";
import {
  googleClientId,
  requestGoogleAuthCode,
} from "@/lib/auth/google-identity";
import { getApiErrorMessage } from "@/utils/apiError";

export function AuthDivider({ label }: { label: string }) {
  return (
    <div className="relative py-2">
      <div className="absolute inset-0 flex items-center" aria-hidden>
        <div className="w-full border-t border-zinc-200" />
      </div>
      <p className="relative mx-auto w-fit bg-white px-3 text-sm text-zinc-500">
        {label}
      </p>
    </div>
  );
}

export function AuthSocialButtons({
  googleLabel,
  lang: _lang,
}: {
  googleLabel: string;
  lang: Locale;
  context?: "signin" | "signup";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const clientId = googleClientId();

  const onGoogleClick = async () => {
    if (!clientId || busy) return;

    setBusy(true);
    setError("");

    try {
      const code = await requestGoogleAuthCode({ clientId });
      const result = await authenticateWithGoogle(code);

      setClientLoggedIn(true, result.user.email);
      completeLoginSession(router, result.token, result.user);
    } catch (err) {
      const message = getApiErrorMessage(err, "Google sign-in failed. Please try again.");
      if (!/cancelled|closed/i.test(message)) {
        setError(message);
      }
    } finally {
      setBusy(false);
    }
  };

  if (!clientId) {
    return (
      <button
        type="button"
        disabled
        className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-zinc-50 py-3 text-sm font-semibold text-zinc-400"
        title="Google sign-in is not configured"
      >
        <FcGoogle className="size-5 shrink-0 opacity-60" aria-hidden />
        {googleLabel}
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => {
          void onGoogleClick();
        }}
        disabled={busy}
        className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg border border-zinc-200 bg-white py-3 text-sm font-semibold text-zinc-900 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <FcGoogle className="size-5 shrink-0" aria-hidden />
        {busy ? "Connecting…" : googleLabel}
      </button>
      {error ? (
        <p className="text-center text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
