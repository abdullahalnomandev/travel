import Image from "next/image";
import Link from "next/link";
import { Calendar, ChevronRight, MapPin, Users } from "lucide-react";
import type { BookingItem } from "./types";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { accountBookingDetailPath } from "@/lib/auth/paths";
import { localeHref } from "@/lib/locale-href";
import { formatMoney } from "@/utils/tourPublic";
import { cn } from "@/lib/utils";
import BookingStatusBadge from "./BookingStatusBadge";

function BookingCard({
  booking,
  dict,
  lang,
}: {
  booking: BookingItem;
  dict: Dictionary;
  lang: Locale;
}) {
  const labels = dict.account.bookings.list;
  const kindLabels = dict.account.bookings.productFilter;
  const isTour = booking.kind === "tour";
  const detailHref = localeHref(lang, accountBookingDetailPath(booking.id));
  const travelTitle =
    booking.pickup && booking.destination
      ? `${booking.pickup} → ${booking.destination}`
      : booking.tourTitle || labels.tourTitle;
  const title = isTour ? booking.tourTitle || labels.tourTitle : travelTitle;
  const priceLabel =
    booking.price != null && booking.price > 0
      ? formatMoney(booking.price, booking.currency ?? "USD")
      : null;

  return (
    <article
      className={cn(
        "group overflow-hidden rounded-2xl border border-zinc-200/90 bg-white",
        "shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all duration-300",
        "hover:border-zinc-300 hover:shadow-[0_12px_40px_-12px_rgba(15,23,42,0.15)]",
      )}
    >
      <div className="flex flex-col sm:flex-row">
        <div className="relative aspect-[16/10] w-full shrink-0 sm:aspect-auto sm:w-44 md:w-52 lg:w-56">
          <Image
            src={booking.imageUrl!}
            alt=""
            fill
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            sizes="(max-width: 640px) 100vw, 224px"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent sm:bg-gradient-to-r sm:from-black/10" />
          <span
            className={cn(
              "absolute left-3 top-3 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white shadow-sm backdrop-blur-sm",
              isTour ? "bg-violet-600/90" : "bg-sky-600/90",
            )}
          >
            {isTour ? kindLabels.tour : kindLabels.travel}
          </span>
        </div>

        <div className="flex min-w-0 flex-1 flex-col p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-mono text-[11px] font-medium uppercase tracking-wider text-zinc-400">
                {booking.reference}
              </p>
              <h2 className="line-clamp-2 text-base font-semibold leading-snug text-zinc-900 sm:text-lg">
                {title}
              </h2>
            </div>
            <BookingStatusBadge status={booking.status} dict={dict} className="shrink-0" />
          </div>

          <ul className="mt-4 flex flex-col gap-2 text-sm text-zinc-600">
            <li className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
                <Calendar className="h-4 w-4" aria-hidden />
              </span>
              <span className="font-medium text-zinc-800">{booking.dateLabel}</span>
            </li>
            {isTour && booking.tourLocation ? (
              <li className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
                  <MapPin className="h-4 w-4" aria-hidden />
                </span>
                <span>{booking.tourLocation}</span>
              </li>
            ) : null}
            <li className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-500">
                <Users className="h-4 w-4" aria-hidden />
              </span>
              <span>
                {booking.passengers}{" "}
                {booking.passengers === 1 ? "guest" : labels.guests.toLowerCase()}
                {isTour && booking.vehicle ? (
                  <span className="text-zinc-400"> · {booking.vehicle}</span>
                ) : null}
              </span>
            </li>
          </ul>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 pt-4">
            {priceLabel ? (
              <p className="text-sm text-zinc-500">
                Total{" "}
                <span className="text-lg font-bold text-zinc-900">{priceLabel}</span>
              </p>
            ) : (
              <span />
            )}
            <Link
              href={detailHref}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-sm font-semibold transition",
                "bg-zinc-900 text-white hover:bg-zinc-800",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900",
              )}
            >
              {labels.viewDetails}
              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}

export default function BookingsList({
  dict,
  lang,
  items,
}: {
  dict: Dictionary;
  lang: Locale;
  items: BookingItem[];
}) {
  return (
    <ul className="space-y-5">
      {items.map((booking) => (
        <li key={booking.id}>
          <BookingCard booking={booking} dict={dict} lang={lang} />
        </li>
      ))}
    </ul>
  );
}
