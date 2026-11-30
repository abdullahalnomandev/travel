import { loadAccountPageContext } from "@/lib/account/page-context";
import { redirectToAccountBookings } from "@/lib/account/redirect";

export default async function AccountIndexPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await loadAccountPageContext(params);
  redirectToAccountBookings(lang);
}
