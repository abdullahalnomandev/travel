import type { Metadata } from "next";
import { Suspense } from "react";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm, { LoginFormFooter } from "@/components/auth/LoginForm";
import LoginSessionExpiredNotice from "@/components/auth/LoginSessionExpiredNotice";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  return buildPageMetadata(getDictionary(asLocale(rawLang)), "login");
}

export default async function LoginPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);
  const t = dict.auth.login;

  return (
    <AuthShell
      dict={dict}
      lang={lang}
      title={t.welcomeTitle}
      subtitle={t.welcomeSubtitle}
      footer={<LoginFormFooter dict={dict} lang={lang} />}
    >
      <Suspense fallback={null}>
        <LoginSessionExpiredNotice />
      </Suspense>
      <LoginForm dict={dict} lang={lang} />
    </AuthShell>
  );
}
