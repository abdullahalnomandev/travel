import type { Metadata } from "next";
import { accountPageMetadata } from "@/lib/seo/account-page-metadata";
import { loadAccountPageContext } from "@/lib/account/page-context";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  return accountPageMetadata(params, "accountTransactions");
}
import TransactionsPage from "@/components/account/transactions";

export default async function AccountTransactionsRoutePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang, dict } = await loadAccountPageContext(params);
  return <TransactionsPage dict={dict} lang={lang} />;
}
