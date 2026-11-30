import { asLocale, getDictionary } from "@/lib/dictionaries";
import AuthShell from "@/components/auth/AuthShell";
import LoginVerifyCodeForm from "@/components/auth/LoginVerifyCodeForm";

export default async function LoginVerifyCodePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang: rawLang } = await params;
  const lang = asLocale(rawLang);
  const dict = getDictionary(lang);
  const t = dict.auth.loginVerify;

  return (
    <AuthShell
      dict={dict}
      lang={lang}
      title={t.welcomeTitle}
      subtitle=""
    >
      <LoginVerifyCodeForm dict={dict} lang={lang} />
    </AuthShell>
  );
}
