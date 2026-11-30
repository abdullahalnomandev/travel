import type { Metadata } from "next";
import { accountPageMetadata } from "@/lib/seo/account-page-metadata";
import { loadAccountPageContext } from "@/lib/account/page-context";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  return accountPageMetadata(params, "accountReviews");
}
import ReviewsPage from "@/components/account/reviews";

export default async function AccountReviewsRoutePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang, dict } = await loadAccountPageContext(params);
  return <ReviewsPage dict={dict} lang={lang} />;
}
