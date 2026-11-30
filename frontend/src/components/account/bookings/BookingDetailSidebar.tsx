"use client";

import Link from "next/link";
import { Ban, CircleCheck, CreditCard, Download, Receipt } from "lucide-react";
import type { BookingItem } from "./types";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { cn } from "@/lib/utils";
import { formatMoney } from "@/utils/tourPublic";
import OrderTicketQr from "@/components/tickets/OrderTicketQr";
import type { BookingOrderExtras } from "./booking-order-extras";
import { bookingDetailCard } from "./booking-detail-ui";

const GOLD_BTN =
  "w-full cursor-pointer inline-flex items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-bold text-white shadow-sm transition-all duration-200 hover:brightness-105 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] disabled:cursor-not-allowed disabled:opacity-60 bg-gradient-to-r from-[color-mix(in_srgb,var(--accent),#000_28%)] to-[var(--accent)]";

const OUTLINE_BTN =
  "w-full cursor-pointer inline-flex items-center justify-center gap-2 rounded-full border border-zinc-200 bg-white px-5 py-3.5 text-sm font-semibold text-zinc-900 shadow-sm transition-all duration-200 hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400 disabled:cursor-not-allowed disabled:opacity-60";

const CANCEL_BTN =
  "w-full cursor-pointer inline-flex items-center justify-center gap-2 rounded-full border border-red-200 bg-white px-5 py-3.5 text-sm font-semibold text-red-600 shadow-sm transition-all duration-200 hover:border-red-300 hover:bg-red-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 disabled:cursor-not-allowed disabled:opacity-60";

export default function BookingDetailSidebar({
  booking,
  extras,
  dict,
  lang,
  canCancel,
  onCancelClick,
}: {
  booking: BookingItem;
  extras: BookingOrderExtras;
  dict: Dictionary;
  lang: Locale;
  canCancel: boolean;
  onCancelClick: () => void;
}) {
  const d = dict.account.bookings.detail;
  const priceLabel =
    booking.price != null && booking.price > 0
      ? formatMoney(booking.price, booking.currency ?? "USD")
      : null;

  const paymentMethod = extras.payment?.method?.toLowerCase() || "stripe";
  const txn = extras.payment?.transaction_number;
  const tourHref = extras.tourId ? localeHref(lang, `/tour/${extras.tourId}`) : null;

  const showTicket =
    booking.status === "confirmed" ||
    booking.status === "cancelled" ||
    (booking.status === "pending" && Boolean(extras.payment));

  const showPayment = priceLabel != null || extras.payment != null;

  return (
    <aside className="flex flex-col gap-5">
      {showPayment ? (
        <section className={cn(bookingDetailCard, "p-5 sm:p-6")}>
          <h2 className="text-base font-bold text-zinc-900">{d.paymentTitle}</h2>
          {priceLabel ? (
            <div className="mt-4 flex items-baseline justify-between gap-3">
              <span className="text-sm text-zinc-500">{d.paymentTotal}</span>
              <span className="text-xl font-bold text-[#111c3f]">{priceLabel}</span>
            </div>
          ) : null}
          <ul className="mt-4 space-y-2.5 text-sm text-zinc-500">
            <li className="flex items-center gap-2.5">
              <CreditCard className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
              <span className="lowercase">{paymentMethod}</span>
            </li>
            {txn ? (
              <li className="flex items-center gap-2.5">
                <Receipt className="h-4 w-4 shrink-0 text-zinc-400" aria-hidden />
                <span className="font-mono text-xs text-zinc-600">{txn}</span>
              </li>
            ) : null}
          </ul>
        </section>
      ) : null}

      {showTicket ? (
        <OrderTicketQr
          orderNumber={booking.reference}
          size={168}
          className="!border-2 !border-dashed !border-[#111c3f]/15 !bg-white !shadow-none"
        />
      ) : null}

      <div className="flex flex-col gap-3">
        {extras.ticketDownloadUrl ? (
          <a
            href={extras.ticketDownloadUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={GOLD_BTN}
          >
            <Download className="h-4 w-4" aria-hidden />
            {d.downloadTicket}
          </a>
        ) : showTicket ? (
          <p className="text-center text-xs text-zinc-500">{d.ticketPreparing}</p>
        ) : null}

        {tourHref ? (
          <Link href={tourHref} className={OUTLINE_BTN}>
            <CircleCheck className="h-4 w-4 text-zinc-600" aria-hidden />
            {d.viewTour}
          </Link>
        ) : null}

        {canCancel ? (
          <button type="button" onClick={onCancelClick} className={CANCEL_BTN}>
            <Ban className="h-4 w-4" aria-hidden />
            {d.cancelBooking}
          </button>
        ) : null}
      </div>
    </aside>
  );
}
