import { loadAccountPageContext } from "@/lib/account/page-context";
import { AccountShell } from "@/components/account";

export default async function AccountLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang, dict } = await loadAccountPageContext(params);

  return (
    <AccountShell dict={dict} lang={lang}>
      {children}
    </AccountShell>
  );
}
