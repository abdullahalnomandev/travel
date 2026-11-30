"use client";

import type { ComponentType } from "react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { toast } from "react-toastify";
import { ArrowLeft, Calendar, Hash, MapPin, Tag, Users } from "lucide-react";
import type { BookingItem } from "./types";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { authPaths } from "@/lib/auth/paths";
import { localeHref } from "@/lib/locale-href";
import { cn } from "@/lib/utils";
import { getApiErrorMessage } from "@/utils/apiError";
import { useCancelUserOrderMutation } from "@/redux/fetures/orders/orderApi";
import BookingStatusBadge from "./BookingStatusBadge";
import BookingCancelModal from "./BookingCancelModal";
import BookingRefundStatus from "./BookingRefundStatus";
import type { OrderCancellationPayload } from "./cancellation-types";
import { bookingDetailCard, bookingDetailLink, bookingDetailMetaIcon } from "./booking-detail-ui";
import BookingDetailSidebar from "./BookingDetailSidebar";
import type { BookingOrderExtras } from "./booking-order-extras";

function KindBadge({
  kind,
  labels,
}: {
  kind: BookingItem["kind"];
  labels: Dictionary["account"]["bookings"]["productFilter"];
}) {
  const isTour = kind === "tour";
  return (
    <span
      className={cn(
        "inline-flex rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider shadow-sm",
        isTour ? "bg-violet-600/95 text-white" : "bg-sky-600/95 text-white",
      )}
    >
      {isTour ? labels.tour : labels.travel}
    </span>
  );
}

function DetailRow({
  icon: Icon,
  label,
  value,
  className,
}: {
  icon: ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex gap-3", className)}>
      <span className={bookingDetailMetaIcon}>
        <Icon className="h-4 w-4" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <dt className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{label}</dt>
        <dd className="mt-0.5 text-sm font-medium text-zinc-900">{value}</dd>
      </div>
    </div>
  );
}

export default function BookingDetailPage({
  booking,
  dict,
  lang,
  orderNumber,
  cancellation,
  orderExtras,
}: {
  booking: BookingItem;
  dict: Dictionary;
  lang: Locale;
  orderNumber: string;
  cancellation?: OrderCancellationPayload | null;
  orderExtras: BookingOrderExtras;
}) {
  const list = dict.account.bookings.list;
  const detail = dict.account.bookings.detail;
  const kindLabels = dict.account.bookings.productFilter;
  const isTour = booking.kind === "tour";
  const backHref = localeHref(lang, authPaths.bookings);

  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelOrder, { isLoading: isCancelling }] = useCancelUserOrderMutation();

  const canCancel = cancellation?.can_cancel === true;

  const handleConfirmCancel = async () => {
    try {
      await cancelOrder({ orderNumber }).unwrap();
      toast.success(detail.cancelSuccess);
      setShowCancelModal(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, detail.cancelError));
    }
  };

  const travelHeroTitle =
    booking.pickup && booking.destination
      ? `${booking.pickup} → ${booking.destination}`
      : booking.tourTitle || detail.title;
  const heroTitle = isTour ? booking.tourTitle || detail.title : travelHeroTitle;

  return (
    <div className="space-y-6 pb-4">
      <Link href={backHref} className={bookingDetailLink}>
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {detail.backToBookings}
      </Link>

      <div className="grid gap-6 lg:grid-cols-3 lg:gap-8">
        <div className="order-2 space-y-6 lg:order-1 lg:col-span-2">
      {booking.imageUrl ? (
        <div className="relative aspect-[21/9] min-h-[10rem] overflow-hidden rounded-2xl shadow-[0_12px_40px_-16px_rgba(15,23,42,0.35)] sm:aspect-[2.4/1]">
          <Image
            src={booking.imageUrl}
            alt=""
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, 896px"
            priority
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/75 via-zinc-950/25 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5 sm:p-8">
            <KindBadge kind={booking.kind} labels={kindLabels} />
            <h1 className="mt-3 line-clamp-2 text-xl font-bold tracking-tight text-white sm:text-2xl md:text-3xl">
              {heroTitle}
            </h1>
            <p className="mt-2 font-mono text-xs font-medium text-white/80 sm:text-sm">{booking.reference}</p>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <KindBadge kind={booking.kind} labels={kindLabels} />
          <h1 className="text-2xl font-bold tracking-tight text-zinc-900 sm:text-3xl">{detail.title}</h1>
          <p className="font-mono text-sm font-semibold text-zinc-500">{booking.reference}</p>
        </div>
      )}

      <div
        className={cn(
          bookingDetailCard,
          "flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6",
        )}
      >
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <span className="flex cursor-default items-center gap-2.5 font-medium text-zinc-800">
            <span className={bookingDetailMetaIcon}>
              <Calendar className="h-4 w-4" aria-hidden />
            </span>
            {booking.dateLabel}
          </span>
          {isTour && booking.tourLocation ? (
            <span className="flex cursor-default items-center gap-2.5 text-zinc-600">
              <span className={bookingDetailMetaIcon}>
                <MapPin className="h-4 w-4" aria-hidden />
              </span>
              {booking.tourLocation}
            </span>
          ) : null}
          <span className="flex cursor-default items-center gap-2.5 text-zinc-600">
            <span className={bookingDetailMetaIcon}>
              <Users className="h-4 w-4" aria-hidden />
            </span>
            {booking.passengers} {booking.passengers === 1 ? "guest" : list.guests.toLowerCase()}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:justify-end">
          <BookingStatusBadge status={booking.status} dict={dict} className="px-3 py-1.5 text-xs" />
        </div>
      </div>

      {cancellation ? <BookingRefundStatus cancellation={cancellation} dict={dict} /> : null}

      <article className={cn(bookingDetailCard, "p-5 sm:p-8")}>
        <h2 className="text-sm font-bold uppercase tracking-wider text-zinc-400">{detail.tripDetails}</h2>
        <dl className="mt-6 grid gap-6 sm:grid-cols-2">
          <DetailRow icon={Hash} label={list.reference} value={booking.reference} />
          {isTour ? (
            <>
              <DetailRow
                icon={Tag}
                label={list.tourTitle}
                value={booking.tourTitle ?? "—"}
                className="sm:col-span-2"
              />
              <DetailRow icon={MapPin} label={list.tourLocation} value={booking.tourLocation ?? "—"} />
              <DetailRow icon={Tag} label={list.tourCategory} value={booking.vehicle} />
              <DetailRow
                icon={Users}
                label={list.guests}
                value={`${booking.passengers} ${booking.passengers === 1 ? "guest" : list.guests.toLowerCase()}`}
              />
              <DetailRow
                icon={Calendar}
                label={detail.dateAndTime}
                value={booking.dateLabel}
                className="sm:col-span-2"
              />
            </>
          ) : (
            <>
              <DetailRow icon={MapPin} label={list.pickup} value={booking.pickup} />
              <DetailRow icon={MapPin} label={list.destination} value={booking.destination} />
              <DetailRow icon={Users} label={list.passengers} value={String(booking.passengers)} />
              <DetailRow icon={Tag} label={list.vehicle} value={booking.vehicle} />
            </>
          )}
        </dl>
      </article>
        </div>

        <div className="order-1 lg:order-2">
          <BookingDetailSidebar
            booking={booking}
            extras={orderExtras}
            dict={dict}
            lang={lang}
            canCancel={canCancel}
            onCancelClick={() => setShowCancelModal(true)}
          />
        </div>
      </div>

      {showCancelModal && (
        <BookingCancelModal
          dict={dict}
          deadlineLabel={cancellation?.cancellation_deadline_label}
          isSubmitting={isCancelling}
          onClose={() => setShowCancelModal(false)}
          onConfirm={handleConfirmCancel}
        />
      )}
    </div>
  );
}
