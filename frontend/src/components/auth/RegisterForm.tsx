"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { authPaths } from "@/lib/auth/paths";
import {
  createRegisterSchema,
  type RegisterFormValues,
} from "@/lib/auth/schemas";
import {
  AuthApiError,
  completeLoginSession,
  registerAccount,
} from "@/lib/auth/api-login";
import { setClientLoggedIn } from "@/lib/auth/client-session";
import { localeHref } from "@/lib/locale-href";
import { AuthDivider, AuthSocialButtons } from "./AuthSocial";
import {
  AuthCheckboxField,
  AuthError,
  AuthField,
  AuthPasswordField,
  AuthSubmitButton,
} from "./AuthField";

export default function RegisterForm({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.auth.register;
  const messages = dict.auth.errors;
  const router = useRouter();
  const [submitError, setSubmitError] = useState("");

  const schema = useMemo(() => createRegisterSchema(messages), [messages]);

  const {
    register,
    handleSubmit,
    setError,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      terms: false,
    },
    mode: "onTouched",
  });

  async function onSubmit(values: RegisterFormValues) {
    setSubmitError("");
    try {
      const result = await registerAccount(
        values.name,
        values.email,
        values.password,
      );
      if (result.debug_verify_url) {
        console.info("Email verification URL:", result.debug_verify_url);
      }
      setClientLoggedIn(true, values.email);
      completeLoginSession(router, result.token, result.user);
    } catch (error) {
      if (
        error instanceof AuthApiError &&
        error.fieldErrors?.email?.length
      ) {
        setSubmitError("");
        setError("email", {
          type: "server",
          message: messages.emailAlreadyRegistered,
        });
        return;
      }
      setSubmitError(
        error instanceof Error ? error.message : messages.generic,
      );
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={handleSubmit(onSubmit, () => setSubmitError(""))}
        className="space-y-5"
        noValidate
      >
        <AuthError message={submitError} />

        <AuthField
          id="register-name"
          label={t.nameLabel}
          placeholder={t.namePlaceholder}
          autoComplete="name"
          error={errors.name?.message}
          {...register("name")}
        />

        <div>
          <AuthField
            id="register-email"
            label={t.emailLabel}
            type="email"
            placeholder={t.emailPlaceholder}
            autoComplete="email"
            error={errors.email?.message}
            {...register("email", {
              onChange: () => {
                if (errors.email?.type === "server") {
                  clearErrors("email");
                }
              },
            })}
          />
          {errors.email?.type === "server" ? (
            <p className="mt-2 text-sm text-zinc-600">
              <Link
                href={localeHref(lang, authPaths.login)}
                className="font-semibold text-zinc-950 underline underline-offset-2 hover:text-zinc-700"
              >
                {t.loginLink}
              </Link>
            </p>
          ) : null}
        </div>

        <AuthPasswordField
          id="register-password"
          label={t.passwordLabel}
          placeholder={t.passwordPlaceholder}
          autoComplete="new-password"
          showLabel={dict.auth.showPassword}
          hideLabel={dict.auth.hidePassword}
          error={errors.password?.message}
          {...register("password")}
        />

        <AuthPasswordField
          id="register-confirm"
          label={t.confirmLabel}
          placeholder={t.confirmPlaceholder}
          autoComplete="new-password"
          showLabel={dict.auth.showPassword}
          hideLabel={dict.auth.hidePassword}
          error={errors.confirmPassword?.message}
          {...register("confirmPassword")}
        />

        <AuthCheckboxField
          id="register-terms"
          label={t.termsLabel}
          error={errors.terms?.message}
          {...register("terms")}
        />

        <AuthSubmitButton
          loading={isSubmitting}
          label={t.submit}
          loadingLabel={t.submitting}
        />
      </form>

      {/* <AuthDivider label={dict.auth.or} />

      <AuthSocialButtons googleLabel={t.signUpWithGoogle} lang={lang} /> */}
    </div>
  );
}

export function RegisterFormFooter({
  dict,
  lang,
}: {
  dict: Dictionary;
  lang: Locale;
}) {
  const t = dict.auth.register;
  return (
    <>
      {t.hasAccount}{" "}
      <Link
        href={localeHref(lang, authPaths.login)}
        className="font-semibold text-zinc-950 hover:underline"
      >
        {t.loginLink}
      </Link>
    </>
  );
}
