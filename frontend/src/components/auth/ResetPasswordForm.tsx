"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { authPaths } from "@/lib/auth/paths";
import {
  createResetPasswordSchema,
  type ResetPasswordFormValues,
} from "@/lib/auth/schemas";
import { localeHref } from "@/lib/locale-href";
import { AuthError, AuthPasswordField, AuthSubmitButton } from "./AuthField";

export default function ResetPasswordForm({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.auth.resetPassword;
  const messages = dict.auth.errors;
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const [done, setDone] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const schema = useMemo(
    () => createResetPasswordSchema(messages),
    [messages],
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
    mode: "onTouched",
  });

  async function onSubmit(_values: ResetPasswordFormValues) {
    setSubmitError("");
    await new Promise((r) => setTimeout(r, 650));
    setDone(true);
  }

  if (done) {
    return (
      <div className="space-y-5 text-center">
        <h2 className="text-xl font-bold text-zinc-950">{t.successTitle}</h2>
        <p className="text-sm leading-relaxed text-zinc-600">{t.successBody}</p>
        <button
          type="button"
          onClick={() => router.push(localeHref(lang, authPaths.login))}
          className="inline-flex w-full items-center justify-center rounded-lg bg-zinc-950 py-3 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          {t.successButton}
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, () => setSubmitError(""))}
      className="space-y-5"
      noValidate
    >
      {!token ? (
        <p className="rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2 text-xs leading-relaxed text-zinc-600">
          {t.invalidTokenNote}
        </p>
      ) : null}

      <AuthError message={submitError} />

      <AuthPasswordField
        id="reset-password"
        label={t.passwordLabel}
        placeholder={t.passwordPlaceholder}
        autoComplete="new-password"
        showLabel={dict.auth.showPassword}
        hideLabel={dict.auth.hidePassword}
        error={errors.password?.message}
        {...register("password")}
      />

      <AuthPasswordField
        id="reset-confirm"
        label={t.confirmLabel}
        placeholder={t.confirmPlaceholder}
        autoComplete="new-password"
        showLabel={dict.auth.showPassword}
        hideLabel={dict.auth.hidePassword}
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      <AuthSubmitButton
        loading={isSubmitting}
        label={t.submit}
        loadingLabel={t.submitting}
      />

      <p className="text-center text-sm">
        <Link
          href={localeHref(lang, authPaths.login)}
          className="font-semibold text-zinc-950 hover:underline"
        >
          {t.backToLogin}
        </Link>
      </p>
    </form>
  );
}
