"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { authPaths } from "@/lib/auth/paths";
import {
  createForgotPasswordSchema,
  type ForgotPasswordFormValues,
} from "@/lib/auth/schemas";
import { localeHref } from "@/lib/locale-href";
import { AuthError, AuthField, AuthSubmitButton } from "./AuthField";

export default function ForgotPasswordForm({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.auth.forgotPassword;
  const messages = dict.auth.errors;
  const [done, setDone] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const schema = useMemo(
    () => createForgotPasswordSchema(messages),
    [messages],
  );

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
    mode: "onTouched",
  });

  async function onSubmit(_values: ForgotPasswordFormValues) {
    setSubmitError("");
    await new Promise((r) => setTimeout(r, 650));
    setDone(true);
  }

  if (done) {
    return (
      <div className="space-y-5 text-center">
        <h2 className="text-xl font-bold text-zinc-950">{t.successTitle}</h2>
        <p className="text-sm leading-relaxed text-zinc-600">{t.successBody}</p>
        <Link
          href={localeHref(lang, authPaths.login)}
          className="inline-flex w-full items-center justify-center rounded-lg bg-zinc-950 py-3 text-sm font-semibold text-white hover:bg-zinc-800"
        >
          {t.successButton}
        </Link>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit, () => setSubmitError(""))}
      className="space-y-5"
      noValidate
    >
      <AuthError message={submitError} />

      <AuthField
        id="forgot-email"
        label={t.emailLabel}
        type="email"
        placeholder={t.emailPlaceholder}
        autoComplete="email"
        error={errors.email?.message}
        {...register("email")}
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
