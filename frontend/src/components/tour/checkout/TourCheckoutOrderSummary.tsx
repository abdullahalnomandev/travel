"use client";

import Image from "next/image";
import { format } from "date-fns";
import { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Gift,
  ThumbsUp,
  Ticket,
  Users,
} from "lucide-react";
import type { Locale } from "@/lib/dictionaries";
import { dateFnsLocale } from "@/lib/date-fns-locale";
import { cn } from "@/lib/utils";
import type { TourListing } from "../tour-listings";

const GOLD = "#c5a028";
const GOLD_BORDER = "#d4b85c";

type Copy = {
  summaryTitle: string;
  tourDate: string;
  travelers: string;
  subtotal: string;
  discount: string;
  total: string;
  promoApplied: string;
  promoLink: string;
  promoPlaceholder: string;
  promoApply: string;
  taxesIncluded: string;
  promoSuccess: string;
};

type Props = {
  tour: TourListing;
  tourDate: Date;
  guestLine: string;
  lang: Locale;
  currency: string;
  discount: number;
  total: number;
  promoLabel: string | null;
  copy: Copy;
  promoInput: string;
  onPromoInputChange: (value: string) => void;
  onApplyPromo: () => void;
  promoError: string | null;
  appliedPromoCode: string | null;
};

export default function TourCheckoutOrderSummary({
  tour,
  tourDate,
  guestLine,
  lang,
  currency,
  discount,
  total,
  promoLabel,
  copy,
  promoInput,
  onPromoInputChange,
  onApplyPromo,
  promoError,
  appliedPromoCode,
}: Props) {
  const [promoOpen, setPromoOpen] = useState(false);
  const locale = dateFnsLocale(lang);
  const dateLine = format(tourDate, "EEEE, MMMM d, yyyy", { locale });
  const timeShort = format(tourDate, "HH:mm", { locale });
  const schedule = `${dateLine}, starts at ${timeShort}`;

  const formatMoney = (amount: number) =>
    `${currency}${Number.isInteger(amount) ? amount : amount.toFixed(2)}`;

  return (
    <div
      className="overflow-hidden rounded-lg bg-white"
      style={{ border: `1px solid ${GOLD_BORDER}` }}
    >
      <div className="border-b border-zinc-200 px-5 py-4">
        <h2 className="text-xl font-bold text-zinc-900">{copy.summaryTitle}</h2>
      </div>

      <div className="px-5 py-4">
        <div className="flex gap-3">
          <div className="relative size-[72px] shrink-0 overflow-hidden rounded-md bg-zinc-100">
            <Image src={tour.imageUrl} alt="" fill className="object-cover" sizes="72px" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-snug text-zinc-900">{tour.title}</p>
            {tour.rating >= 4.5 ? (
              <span className="mt-2 inline-block rounded bg-zinc-900 px-2 py-0.5 text-[11px] font-semibold text-white">
                Top rated
              </span>
            ) : null}
          </div>
        </div>

        <ul className="mt-5 space-y-3.5 text-[15px] text-zinc-800">
          <SummaryRow icon={<Ticket className="size-[18px]" />} text={tour.title} />
          <SummaryRow icon={<CalendarDays className="size-[18px]" />} text={schedule} />
          <SummaryRow icon={<Users className="size-[18px]" />} text={guestLine} />
          <SummaryRow
            icon={<CheckCircle2 className="size-[18px] text-emerald-600" />}
            text="Free cancellation"
            sub="Until 24 hours before"
          />
          <SummaryRow
            icon={<ThumbsUp className="size-[18px]" style={{ color: GOLD }} />}
            text="Great value"
            sub="Customers rated this 4.5/5 for value for money"
          />
        </ul>

        {discount > 0 ? (
          <p className="mt-4 text-right text-sm font-medium text-emerald-700">
            −{formatMoney(discount)}
            {promoLabel ? ` · ${promoLabel}` : ` · ${copy.promoApplied}`}
          </p>
        ) : null}

        <div className="mt-5 border-t border-zinc-200 pt-4">
          <button
            type="button"
            onClick={() => setPromoOpen((open) => !open)}
            className="flex w-full items-center gap-2 text-left text-[15px] font-semibold underline decoration-[#c5a028]/60 underline-offset-2"
            style={{ color: GOLD }}
          >
            <Gift className="size-5 shrink-0" style={{ color: GOLD }} aria-hidden />
            {copy.promoLink}
            <ChevronRight
              className={cn(
                "ml-auto size-4 shrink-0 transition-transform",
                promoOpen && "rotate-90",
              )}
              style={{ color: GOLD }}
              aria-hidden
            />
          </button>

          {promoOpen ? (
            <div className="mt-4 space-y-3">
              <input
                value={promoInput}
                onChange={(e) => onPromoInputChange(e.target.value)}
                placeholder={copy.promoPlaceholder}
                className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 outline-none placeholder:text-zinc-400 focus:border-[#c5a028] focus:ring-1 focus:ring-[#c5a028]/30"
              />
              <button
                type="button"
                onClick={onApplyPromo}
                className="flex h-11 w-full items-center justify-center rounded-lg text-base font-bold text-white transition hover:opacity-95"
                style={{ backgroundColor: GOLD }}
              >
                {copy.promoApply}
              </button>
              {promoError ? (
                <p className="text-sm font-medium text-rose-600" role="alert">
                  {promoError}
                </p>
              ) : null}
              {appliedPromoCode && !promoError ? (
                <p className="text-sm font-medium text-emerald-700">
                  {copy.promoSuccess
                    .replace("{code}", appliedPromoCode)
                    .replace("{label}", promoLabel ?? "")}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>

      <div className="border-t border-zinc-200 bg-zinc-100/90 px-5 py-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-lg font-bold text-zinc-900">{copy.total}</p>
            <p className="text-xs text-zinc-500">{copy.taxesIncluded}</p>
          </div>
          <p className="text-2xl font-bold tabular-nums text-zinc-900">
            {formatMoney(total)}
          </p>
        </div>
      </div>
    </div>
  );
}

function SummaryRow({
  icon,
  text,
  sub,
}: {
  icon: React.ReactNode;
  text: string;
  sub?: string;
}) {
  return (
    <li className="flex gap-2.5">
      <span className="mt-0.5 shrink-0 text-zinc-600">{icon}</span>
      <span className="min-w-0">
        <span className="block leading-snug">{text}</span>
        {sub ? <span className="mt-0.5 block text-sm text-zinc-500">{sub}</span> : null}
      </span>
    </li>
  );
}
