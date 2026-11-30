import type { Metadata } from "next";
import { accountPageMetadata } from "@/lib/seo/account-page-metadata";
import { loadAccountPageContext } from "@/lib/account/page-context";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  return accountPageMetadata(params, "accountProfile");
}
import { ProfilePage } from "@/components/account";

export default async function AccountProfileRoutePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang, dict } = await loadAccountPageContext(params);
  return <ProfilePage dict={dict} lang={lang} />;
}
