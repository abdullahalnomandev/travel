import type { Metadata } from "next";
import { accountPageMetadata } from "@/lib/seo/account-page-metadata";
import { loadAccountPageContext } from "@/lib/account/page-context";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  return accountPageMetadata(params, "accountSavedTours");
}
import { SavedToursPage } from "@/components/account";

export default async function AccountSavedToursRoutePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang, dict } = await loadAccountPageContext(params);
  return <SavedToursPage dict={dict} lang={lang} />;
}
