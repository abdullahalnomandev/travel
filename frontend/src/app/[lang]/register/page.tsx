import type { Metadata } from "next";
import { asLocale, getDictionary } from "@/lib/dictionaries";
import { buildPageMetadata } from "@/lib/seo/metadata";
import AuthShell from "@/components/auth/AuthShell";
import RegisterForm, { RegisterFormFooter } from "@/components/auth/RegisterForm";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang: rawLang } = await params;
  return buildPageMetadata(getDictionary(asLocale(rawLang)), "register");
}

export default async function RegisterPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);
  const t = dict.auth.register;

  return (
    <AuthShell
      dict={dict}
      lang={lang}
      title={t.welcomeTitle}
      subtitle={t.welcomeSubtitle}
      footer={<RegisterFormFooter dict={dict} lang={lang} />}
    >
      <RegisterForm dict={dict} lang={lang} />
    </AuthShell>
  );
}
