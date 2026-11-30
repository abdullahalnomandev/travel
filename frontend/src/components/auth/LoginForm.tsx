"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { authPaths } from "@/lib/auth/paths";
import {
  createLoginEmailCodeSchema,
  createLoginPasswordSchema,
  type LoginEmailCodeFormValues,
  type LoginPasswordFormValues,
} from "@/lib/auth/schemas";
import { localeHref } from "@/lib/locale-href";
import {
  AuthApiError,
  completeLoginSession,
  loginWithPassword,
  requestLoginCode,
} from "@/lib/auth/api-login";
import { setClientLoggedIn } from "@/lib/auth/client-session";
import { saveLoginCodeDebugOtp, saveLoginCodeEmail } from "@/utils/loginCode";
import { AuthDivider, AuthSocialButtons } from "./AuthSocial";
import {
  AuthError,
  AuthField,
  AuthPasswordField,
  AuthSubmitButton,
  AuthTextButton,
} from "./AuthField";

type LoginMode = "code" | "password";

const SERVER_ERROR_HINT =
  "Something went wrong on our end. Please try again in a moment.";

function LoginModeTip({
  id,
  message,
}: {
  id: string;
  message: string;
}) {
  return (
    <div
      id={id}
      role="tooltip"
      className="absolute bottom-full left-1/2 z-20 mb-2 w-[min(100%,16rem)] -translate-x-1/2 rounded-lg bg-zinc-900 px-3 py-2 text-center text-[11px] leading-snug text-white shadow-lg"
    >
      {message}
      <span
        className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-zinc-900"
        aria-hidden
      />
    </div>
  );
}

function resolveLoginErrorMessage(
  error: unknown,
  messages: Dictionary["auth"]["errors"],
): string {
  const asAccountNotFound = (text: string | undefined) => {
    if (!text) return null;
    if (/no account found/i.test(text) || /please sign up/i.test(text)) {
      return messages.accountNotFound;
    }
    return null;
  };

  if (error instanceof AuthApiError) {
    const fieldMessage = error.fieldErrors?.email?.[0];
    const accountError =
      asAccountNotFound(fieldMessage) ?? asAccountNotFound(error.message);
    if (accountError) return accountError;
    if (fieldMessage) return fieldMessage;
    if (
      error.message &&
      error.message !== "Validation failed" &&
      error.message !== SERVER_ERROR_HINT
    ) {
      return error.message;
    }
    return messages.invalidCredentials;
  }

  if (error instanceof Error && error.message) {
    if (error.message === SERVER_ERROR_HINT) {
      return messages.invalidCredentials;
    }
    return asAccountNotFound(error.message) ?? error.message;
  }

  return messages.generic;
}

export default function LoginForm({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.auth.login;
  const messages = dict.auth.errors;
  const router = useRouter();
  const [mode, setMode] = useState<LoginMode>("password");
  const [submitError, setSubmitError] = useState("");
  const [otpTipOpen, setOtpTipOpen] = useState(false);

  const codeSchema = useMemo(
    () => createLoginEmailCodeSchema(messages),
    [messages],
  );
  const passwordSchema = useMemo(
    () => createLoginPasswordSchema(messages),
    [messages],
  );

  const codeForm = useForm<LoginEmailCodeFormValues>({
    resolver: zodResolver(codeSchema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  const passwordForm = useForm<LoginPasswordFormValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: { email: "", password: "" },
    mode: "onTouched",
  });

  useEffect(() => {
    if (!otpTipOpen) return;
    const timer = window.setTimeout(() => setOtpTipOpen(false), 4000);
    return () => window.clearTimeout(timer);
  }, [otpTipOpen]);

  async function onCodeSubmit(values: LoginEmailCodeFormValues) {
    setSubmitError("");
    try {
      const result = await requestLoginCode(values.email);
      saveLoginCodeEmail(values.email);
      saveLoginCodeDebugOtp(result.debug_otp);
      router.push(localeHref(lang, authPaths.loginVerifyCode));
    } catch (error) {
      setSubmitError(resolveLoginErrorMessage(error, messages));
    }
  }

  async function onPasswordSubmit(values: LoginPasswordFormValues) {
    setSubmitError("");
    try {
      const result = await loginWithPassword(values.email, values.password);
      setClientLoggedIn(true, values.email);
      completeLoginSession(router, result.token!, result.user!);
    } catch (error) {
      setSubmitError(resolveLoginErrorMessage(error, messages));
    }
  }

  const switchToPassword = () => {
    setSubmitError("");
    setOtpTipOpen(false);
    const email = codeForm.getValues("email");
    if (email) passwordForm.setValue("email", email);
    setMode("password");
  };

  const switchToCode = () => {
    setSubmitError("");
    const email = passwordForm.getValues("email");
    if (email) codeForm.setValue("email", email);
    setMode("code");
    setOtpTipOpen(true);
  };

  return (
    <div className="space-y-6">
      <AuthError message={submitError} />

      {mode === "code" ? (
        <form
          onSubmit={codeForm.handleSubmit(onCodeSubmit)}
          className="space-y-5"
          noValidate
        >
          <div className="relative">
            {otpTipOpen ? (
              <LoginModeTip id="login-otp-tip" message={t.emailCodeHint} />
            ) : null}
            <AuthField
              id="login-email-code"
              label={t.emailLabel}
              type="email"
              placeholder={t.emailPlaceholder}
              autoComplete="email"
              title={t.emailCodeHint}
              aria-describedby={otpTipOpen ? "login-otp-tip" : undefined}
              error={codeForm.formState.errors.email?.message}
              {...codeForm.register("email")}
            />
          </div>

          <AuthSubmitButton
            loading={codeForm.formState.isSubmitting}
            label={t.emailCodeSubmit}
            loadingLabel={t.emailCodeSubmitting}
          />

          <AuthTextButton type="button" onClick={switchToPassword}>
            {t.usePassword}
          </AuthTextButton>
        </form>
      ) : (
        <form
          onSubmit={passwordForm.handleSubmit(onPasswordSubmit)}
          className="space-y-5"
          noValidate
        >
          <AuthField
            id="login-email-password"
            label={t.emailLabel}
            type="email"
            placeholder={t.emailPlaceholder}
            autoComplete="email"
            error={passwordForm.formState.errors.email?.message}
            {...passwordForm.register("email")}
          />

          <AuthPasswordField
            id="login-password"
            label={t.passwordLabel}
            placeholder={t.passwordPlaceholder}
            autoComplete="current-password"
            showLabel={dict.auth.showPassword}
            hideLabel={dict.auth.hidePassword}
            error={passwordForm.formState.errors.password?.message}
            {...passwordForm.register("password")}
          />

          <div className="flex justify-end">
            <Link
              href={localeHref(lang, authPaths.forgotPassword)}
              className="cursor-pointer text-sm font-semibold text-zinc-950 hover:underline"
            >
              {t.forgotLink}
            </Link>
          </div>

          <AuthSubmitButton
            loading={passwordForm.formState.isSubmitting}
            label={t.submit}
            loadingLabel={t.submitting}
          />

          <div className="group/otp relative">
            <div className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-2 w-[min(100%,16rem)] -translate-x-1/2 rounded-lg bg-zinc-900 px-3 py-2 text-center text-[11px] leading-snug text-white opacity-0 shadow-lg transition-opacity group-hover/otp:opacity-100 group-focus-within/otp:opacity-100">
              {t.emailCodeHint}
              <span
                className="absolute -bottom-1 left-1/2 size-2 -translate-x-1/2 rotate-45 bg-zinc-900"
                aria-hidden
              />
            </div>
            <AuthTextButton type="button" onClick={switchToCode}>
              {t.useEmailCode}
            </AuthTextButton>
          </div>
        </form>
      )}

      {/* <AuthDivider label={dict.auth.or} /> */}

      {/* <AuthSocialButtons googleLabel={t.signInWithGoogle} lang={lang} /> */}
    </div>
  );
}

export function LoginFormFooter({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.auth.login;
  return (
    <>
      {t.noAccount}{" "}
      <Link
        href={localeHref(lang, authPaths.register)}
        className="font-semibold text-zinc-950 hover:underline"
      >
        {t.registerLink}
      </Link>
    </>
  );
}
