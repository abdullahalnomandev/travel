import type { Metadata } from "next";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";
import AuthShell from "@/components/auth/AuthShell";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  return buildPageMetadata(getDictionary(asLocale(rawLang)), "forgotPassword");
}

export default async function ForgotPasswordPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);
  const t = dict.auth.forgotPassword;

  return (
    <AuthShell
      dict={dict}
      lang={lang}
      title={t.welcomeTitle}
      subtitle={t.welcomeSubtitle}
    >
      <ForgotPasswordForm dict={dict} lang={lang} />
    </AuthShell>
  );
}
