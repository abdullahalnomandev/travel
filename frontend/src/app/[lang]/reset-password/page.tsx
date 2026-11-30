import type { Metadata } from "next";
import { Suspense } from "react";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";
import AuthShell from "@/components/auth/AuthShell";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";

function ResetPasswordContent({
  dict,
  lang,
}: {
  dict: ReturnType<typeof getDictionary>;
  lang: ReturnType<typeof asLocale>;
}) {
  const t = dict.auth.resetPassword;
  return (
    <AuthShell
      dict={dict}
      lang={lang}
      title={t.welcomeTitle}
      subtitle={t.welcomeSubtitle}
    >
      <ResetPasswordForm dict={dict} lang={lang} />
    </AuthShell>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  return buildPageMetadata(getDictionary(asLocale(rawLang)), "resetPassword");
}

export default async function ResetPasswordPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);

  return (
    <Suspense fallback={null}>
      <ResetPasswordContent dict={dict} lang={lang} />
    </Suspense>
  );
}
