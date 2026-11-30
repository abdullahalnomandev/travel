import type { Metadata } from "next";
import { accountPageMetadata } from "@/lib/seo/account-page-metadata";
import BookingDetailClient from "@/components/account/bookings/BookingDetailClient";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; bookingId: string }>;
}): Promise<Metadata> {
  return accountPageMetadata(params, "accountBookings");
}
import { loadAccountPageContext } from "@/lib/account/page-context";

export default async function AccountBookingDetailRoutePage({
  params,
}: {
  params: Promise<{ lang: string; bookingId: string }>;
}) {
  const { lang: rawLang, bookingId } = await params;
  const { lang, dict } = await loadAccountPageContext(Promise.resolve({ lang: rawLang }));
  const orderNumber = decodeURIComponent(bookingId);

  return (
    <BookingDetailClient dict={dict} lang={lang} orderNumber={orderNumber} />
  );
}
