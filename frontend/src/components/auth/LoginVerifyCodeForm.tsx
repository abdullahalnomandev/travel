"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import OTPInput from "react-otp-input";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { authPaths } from "@/lib/auth/paths";
import {
  completeLoginSession,
  requestLoginCode,
  verifyLoginCode,
} from "@/lib/auth/api-login";
import { setClientLoggedIn } from "@/lib/auth/client-session";
import { localeHref } from "@/lib/locale-href";
import {
  clearLoginCodeEmail,
  getLoginCodeDebugOtp,
  getLoginCodeEmail,
  saveLoginCodeDebugOtp,
} from "@/utils/loginCode";
import { AuthError, AuthSubmitButton } from "./AuthField";
import { cn } from "@/lib/utils";

export default function LoginVerifyCodeForm({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.auth.loginVerify;
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [debugOtp, setDebugOtp] = useState("");
  const [otpTipOpen, setOtpTipOpen] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);

  useEffect(() => {
    const stored = getLoginCodeEmail();
    if (!stored) {
      router.replace(localeHref(lang, authPaths.login));
      return;
    }
    setEmail(stored);
    const storedOtp = getLoginCodeDebugOtp();
    if (storedOtp) {
      setDebugOtp(storedOtp);
      setOtpTipOpen(true);
    }
  }, [lang, router]);

  useEffect(() => {
    if (!otpTipOpen || !debugOtp) return;
    const timer = window.setTimeout(() => setOtpTipOpen(false), 8000);
    return () => window.clearTimeout(timer);
  }, [otpTipOpen, debugOtp]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitError("");

    if (code.length !== 6) {
      setSubmitError("Please enter the 6-digit code.");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await verifyLoginCode(email, code);
      clearLoginCodeEmail();
      setClientLoggedIn(true, email);
      completeLoginSession(router, result.token, result.user);
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : dict.auth.errors.generic,
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function onResend() {
    if (!email || isResending) return;
    setSubmitError("");
    setIsResending(true);
    try {
      const result = await requestLoginCode(email);
      saveLoginCodeDebugOtp(result.debug_otp);
      if (result.debug_otp) {
        setDebugOtp(result.debug_otp);
        setOtpTipOpen(true);
      }
    } catch (error) {
      setSubmitError(
        error instanceof Error ? error.message : dict.auth.errors.generic,
      );
    } finally {
      setIsResending(false);
    }
  }

  if (!email) {
    return null;
  }

  return (
    <div className="space-y-6">
      <p className="text-center text-sm leading-relaxed text-zinc-600">
        {t.welcomeSubtitle}{" "}
        <span className="font-semibold text-zinc-900">{email}</span>
      </p>

      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <AuthError message={submitError} />

        <div className="relative">
          {debugOtp && otpTipOpen ? (
            <div
              id="login-debug-otp-tip"
              role="tooltip"
              className="absolute bottom-full left-1/2 z-20 mb-2 w-[min(100%,16rem)] -translate-x-1/2 rounded-lg bg-zinc-900 px-3 py-2 text-center text-[11px] leading-snug text-white shadow-lg"
            >
              <span className="block text-zinc-300">{t.debugOtpTip}</span>
              <span className="mt-1 block font-mono text-base font-semibold tracking-[0.2em]">
                {debugOtp}
              </span>
              <span
                className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-zinc-900"
                aria-hidden
              />
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <p className="block text-sm font-semibold text-zinc-950">{t.codeLabel}</p>
            {debugOtp ? (
              <button
                type="button"
                onClick={() => setOtpTipOpen((open) => !open)}
                className="cursor-pointer text-xs font-semibold text-zinc-500 hover:text-zinc-900 hover:underline"
                aria-describedby={otpTipOpen ? "login-debug-otp-tip" : undefined}
                title={`${t.debugOtpTip}: ${debugOtp}`}
              >
                {t.debugOtpTip}
              </button>
            ) : null}
          </div>
          <div className="mt-3">
            <OTPInput
              value={code}
              onChange={setCode}
              numInputs={6}
              skipDefaultStyles
              inputType="tel"
              containerStyle={{ justifyContent: "space-between", gap: "6px" }}
              renderInput={(props) => (
                <input
                  {...props}
                  className={cn(
                    "h-12 w-10 rounded-lg border border-zinc-200 bg-white text-center text-lg font-semibold text-zinc-900 outline-none transition focus:border-zinc-400 focus:ring-2 focus:ring-zinc-900/5 sm:w-11",
                  )}
                />
              )}
            />
          </div>
        </div>

        <AuthSubmitButton
          loading={isSubmitting}
          label={t.submit}
          loadingLabel={t.submitting}
        />
      </form>

      <p className="text-center text-sm text-zinc-600">
        Didn&apos;t get a code?{" "}
        <button
          type="button"
          onClick={onResend}
          disabled={isResending}
          className="cursor-pointer font-semibold text-zinc-950 hover:underline disabled:cursor-not-allowed disabled:opacity-60"
        >
          {isResending ? t.resending : t.resend}
        </button>
      </p>

      <p className="text-center text-sm text-zinc-600">
        <Link
          href={localeHref(lang, authPaths.login)}
          className="cursor-pointer font-semibold text-zinc-950 hover:underline"
        >
          {t.backToLogin}
        </Link>
      </p>
    </div>
  );
}
