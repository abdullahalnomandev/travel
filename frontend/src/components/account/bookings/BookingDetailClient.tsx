"use client";

import { IconLoader2 } from "@tabler/icons-react";
import Link from "next/link";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { authPaths } from "@/lib/auth/paths";
import { localeHref } from "@/lib/locale-href";
import { useAuthToken } from "@/hooks/useAuthToken";
import { useGetUserOrderQuery } from "@/redux/fetures/orders/orderApi";
import { mapUserOrderToBooking } from "./map-user-order";
import type { OrderCancellationPayload } from "./cancellation-types";
import { parseBookingOrderExtras } from "./booking-order-extras";
import BookingDetailPage from "./BookingDetailPage";

export default function BookingDetailClient({
  dict,
  lang,
  orderNumber,
}: {
  dict: Dictionary;
  lang: Locale;
  orderNumber: string;
}) {
  const t = dict.account.bookings;
  const { token, isReady } = useAuthToken();
  const { data, isLoading, isError, refetch } = useGetUserOrderQuery(orderNumber, {
    skip: !token || !orderNumber,
  });

  const backHref = localeHref(lang, authPaths.bookings);

  if (!isReady) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-zinc-500">
        <IconLoader2 className="h-6 w-6 animate-spin" aria-hidden />
      </div>
    );
  }

  if (!token) {
    return (
      <div className="space-y-4 rounded-xl border border-dashed border-zinc-300 bg-zinc-50/80 px-4 py-12 text-center">
        <p className="text-sm text-zinc-600">{t.signInRequired}</p>
        <Link
          href={localeHref(lang, authPaths.login)}
          className="cursor-pointer text-sm font-semibold text-zinc-900 underline underline-offset-2"
        >
          Sign in
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center gap-2 py-16 text-zinc-500">
        <IconLoader2 className="h-6 w-6 animate-spin" aria-hidden />
        <span className="text-sm">{t.loading}</span>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="space-y-4 rounded-xl border border-red-200 bg-red-50/80 px-4 py-12 text-center">
        <p className="text-sm text-red-800">{t.loadError}</p>
        <button
          type="button"
          onClick={() => refetch()}
          className="cursor-pointer text-sm font-semibold text-red-900 underline underline-offset-2"
        >
          {t.retry}
        </button>
        <Link
          href={backHref}
          className="block cursor-pointer text-sm font-semibold text-zinc-700 underline-offset-2 hover:underline"
        >
          ← {dict.account.bookings.detail.backToBookings}
        </Link>
      </div>
    );
  }

  const booking = mapUserOrderToBooking(data as Record<string, unknown>);
  const cancellation = (data as { cancellation?: OrderCancellationPayload | null }).cancellation ?? null;
  const orderExtras = parseBookingOrderExtras(data as Record<string, unknown>);

  return (
    <BookingDetailPage
      booking={booking}
      dict={dict}
      lang={lang}
      orderNumber={orderNumber}
      cancellation={cancellation}
      orderExtras={orderExtras}
    />
  );
}
