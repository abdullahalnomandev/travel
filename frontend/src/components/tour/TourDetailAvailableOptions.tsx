"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Clock,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";
import TourStartingTimePicker from "@/components/tour/TourStartingTimePicker";
import PickupPlaceSelect, { transferForRate } from "@/components/booking/PickupPlaceSelect";
import {
  buildTourCheckoutHref,
  tourBookingDateToCheckoutDate,
  type TourGuestCounts,
} from "@/lib/tour/booking";
import { formatCouponMoney } from "@/components/tour-details/tour-coupon-apply";
import {
  appliedOrderTotals,
  categoryKey,
  findAvailabilitySlot,
  getTourPricingCategories,
  guestLimits,
  isUnitPricedCategory,
  lineItemsFromGuests,
  livePricesFromSlot,
  clockTimeFromIso,
  flexiblePickupTimeChoices,
  needsFlexiblePickupTimes,
  optionAllowedStartTimeIds,
  passengersForRate,
  startTimeChoicesForOption,
  totalGuestQuantity,
} from "@/utils/pricingCategories";
import { checkoutCurrencyCode } from "@/lib/currency";
import { findBokunPlaceIdByLabel } from "@/lib/tour/match-bokun-place";
import { formatGuestLimitMessage } from "./tour-detail-copy";
import { useTourDetailBooking } from "./TourDetailBookingContext";

const DISPLAY_DATE_LOCALE: Record<string, string> = {
  en: "en-US",
  zh: "zh-CN",
  ar: "ar",
  es: "es",
  fr: "fr",
  de: "de",
  it: "it",
};

const DEFAULT_TIMES = [
  { value: "09:00 AM", label: "09:00 AM" },
  { value: "10:30 AM", label: "10:30 AM" },
  { value: "12:00 PM", label: "12:00 PM" },
];

function formatDisplayDate(dateString: string, lang: string) {
  const date = new Date(`${dateString}T00:00:00`);
  const locale = DISPLAY_DATE_LOCALE[lang] ?? lang;
  return date.toLocaleDateString(locale, {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function legacyGuestsFromQuantities(
  quantities: Record<string, number>,
  categories: ReturnType<typeof getTourPricingCategories>,
): TourGuestCounts {
  let adult = 0;
  let youth = 0;
  let child = 0;
  let infant = 0;

  for (const category of categories) {
    const qty = Number(quantities[categoryKey(category)] ?? 0);
    if (qty <= 0) continue;
    const ticket = String(category.ticketCategory || "").toUpperCase();
    if (ticket === "INFANT") infant += qty;
    else if (ticket === "CHILD") child += qty;
    else if (ticket === "YOUTH" || ticket === "TEEN") youth += qty;
    else if (isUnitPricedCategory(category)) continue;
    else adult += qty;
  }

  return {
    adult: Math.max(1, adult),
    youth,
    child,
    infant,
  };
}

export default function TourDetailAvailableOptions() {
  const {
    lang,
    d,
    tour,
    apiTour,
    availability,
    selectedDateStr,
    dateSlots,
    guestQty,
    appliedCoupon,
    selectedOptionId,
    setSelectedOptionId,
    fromBokun,
    fromTransportSearch,
    transportFrom,
    transportTo,
    transportPickup,
  } = useTourDetailBooking();

  const ui = d.bookingUi;

  const bookingType = String(
    (availability as { booking_type?: string } | undefined)?.booking_type ??
    apiTour.bokun_booking_type ??
    "",
  ).toUpperCase();
  const preferredPickupClock = clockTimeFromIso(transportPickup);

  const pricingCategories = useMemo(
    () => getTourPricingCategories(apiTour),
    [apiTour],
  );

  const options = useMemo(() => {
    const base = (apiTour.options as Array<Record<string, unknown>>) ?? [];
    return base.map((option) => {
      const rateId = option.bokun_rate_id as string | number | undefined;
      const pricedSlot =
        dateSlots.find(
          (slot) =>
            rateId &&
            (slot as { prices?: Record<string, unknown> }).prices?.[String(rateId)],
        ) ?? dateSlots[0];
      const prices = livePricesFromSlot(pricedSlot, rateId);
      const bokunTimes = fromBokun
        ? startTimeChoicesForOption(dateSlots, option)
        : DEFAULT_TIMES;
      const flexiblePickup =
        fromBokun && needsFlexiblePickupTimes(bokunTimes, bookingType);
      const times = flexiblePickup
        ? flexiblePickupTimeChoices(bokunTimes[0]?.startTimeId)
        : bokunTimes.length
          ? bokunTimes
          : DEFAULT_TIMES;

      return {
        ...option,
        times: times as Array<{
          value: string;
          label: string;
          startTimeId?: string | number;
        }>,
        flexiblePickup,
        livePrices: prices,
      } as Record<string, unknown> & {
        id?: string | number;
        name?: string;
        title?: string;
        duration?: string;
        bokun_rate_id?: string | number;
        min_per_booking?: number;
        max_per_booking?: number;
        times: Array<{
          value: string;
          label: string;
          startTimeId?: string | number;
        }>;
        flexiblePickup: boolean;
        livePrices: ReturnType<typeof livePricesFromSlot>;
      };
    });
  }, [apiTour.options, fromBokun, dateSlots, bookingType]);

  const [timesByOption, setTimesByOption] = useState<Record<string, string>>({});
  const [pickupByOption, setPickupByOption] = useState<Record<string, number | null>>(
    {},
  );
  const [dropoffByOption, setDropoffByOption] = useState<
    Record<string, number | null>
  >({});
  const transportPlacesHydratedRef = useRef(false);

  const singleOptionMode = options.length === 1;

  useEffect(() => {
    setTimesByOption((prev) => {
      const next = { ...prev };
      options.forEach((opt) => {
        const id = String(opt.id);
        const valid = (opt.times || []).map((time) => String(time.value));
        if (!valid.length) return;
        if (valid.includes(String(next[id]))) return;
        if (opt.flexiblePickup) {
          const preferred =
            (preferredPickupClock && valid.includes(preferredPickupClock)
              ? preferredPickupClock
              : null) ||
            (valid.includes("10:00") ? "10:00" : valid[0]);
          next[id] = preferred;
          return;
        }
        next[id] = valid[0];
      });
      return next;
    });
  }, [options, preferredPickupClock]);

  useEffect(() => {
    if (singleOptionMode && options[0]?.id != null) {
      setSelectedOptionId(options[0].id as string | number);
    }
  }, [singleOptionMode, options, setSelectedOptionId]);

  useEffect(() => {
    transportPlacesHydratedRef.current = false;
  }, [tour.id, transportFrom, transportTo]);

  useEffect(() => {
    if (!fromTransportSearch || !availability || transportPlacesHydratedRef.current) {
      return;
    }
    if (!transportFrom && !transportTo) return;

    setPickupByOption((prev) => {
      const next = { ...prev };
      for (const option of options) {
        const idKey = String(option.id);
        const transfer = transferForRate(
          availability,
          option.bokun_rate_id as string | number,
        );
        if (transportFrom && transfer.pickupPlaces.length > 0) {
          const placeId = findBokunPlaceIdByLabel(
            transfer.pickupPlaces,
            transportFrom,
          );
          if (placeId) next[idKey] = placeId;
        }
      }
      return next;
    });

    setDropoffByOption((prev) => {
      const next = { ...prev };
      for (const option of options) {
        const idKey = String(option.id);
        const transfer = transferForRate(
          availability,
          option.bokun_rate_id as string | number,
        );
        if (transportTo && transfer.dropoffPlaces.length > 0) {
          const placeId = findBokunPlaceIdByLabel(
            transfer.dropoffPlaces,
            transportTo,
          );
          if (placeId) next[idKey] = placeId;
        }
      }
      return next;
    });

    transportPlacesHydratedRef.current = true;
  }, [
    fromTransportSearch,
    availability,
    options,
    transportFrom,
    transportTo,
  ]);

  if (!selectedDateStr) {
    return null;
  }

  if (!options.length) {
    return (
      <div className="rounded-2xl border border-amber-100 bg-amber-50 px-5 py-4 text-sm text-amber-900">
        {ui.noOptionsForDate}
      </div>
    );
  }

  const activeId = selectedOptionId ?? options[0]?.id;

  return (
    <section className="mt-8">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <h2 className="font-heading text-lg font-bold tracking-tight text-zinc-900 sm:text-xl">
          {options.length === 1
            ? ui.chooseFromOptionsOne
            : ui.chooseFromOptionsMany.replace("{count}", String(options.length))}
        </h2>
        <p className="text-[13px] text-zinc-500">
          {formatDisplayDate(selectedDateStr, lang)}
        </p>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 md:items-stretch">
        {options.map((option) => {
          const optionId = option.id as string | number;
          const idKey = String(optionId);
          const isSelected =
            singleOptionMode || String(activeId) === idKey;
          const timesList = option.times ?? [];
          const singleTime = timesList.length === 1;
          const selectedTime =
            timesByOption[idKey] || String(option.times?.[0]?.value ?? "");
          const timeEntry =
            option.times?.find((t) => String(t.value) === selectedTime) ||
            option.times?.[0];
          const slot = findAvailabilitySlot(
            dateSlots,
            selectedTime,
            option.bokun_rate_id as string | number,
            optionAllowedStartTimeIds(option),
          );
          const limits = guestLimits({ option, slot, tour: apiTour });
          const slotLivePrices = livePricesFromSlot(
            slot,
            option.bokun_rate_id as string | number,
          );
          const guestLines = lineItemsFromGuests(
            guestQty,
            pricingCategories,
            slotLivePrices,
            apiTour,
          );
          const totalGuests = totalGuestQuantity(guestQty);
          const guestError = formatGuestLimitMessage(ui, {
            ...limits,
            total: totalGuests,
          });
          let subtotal = guestLines.reduce((sum, row) => sum + row.total, 0);
          if (subtotal < 0.005) {
            subtotal = lineItemsFromGuests(
              guestQty,
              pricingCategories,
              null,
              apiTour,
            ).reduce((sum, row) => sum + row.total, 0);
          }
          const currency = checkoutCurrencyCode(String(apiTour.currency ?? ""));
          const { discountCents, totalCents } = appliedOrderTotals(
            apiTour,
            isSelected ? appliedCoupon : null,
            Math.round(subtotal * 100),
          );
          const transfer = transferForRate(
            availability,
            option.bokun_rate_id as string | number,
          );
          const pickupPlaceId = pickupByOption[idKey] ?? null;
          const dropoffPlaceId = dropoffByOption[idKey] ?? null;
          const pickupBlocked =
            transfer.pickupRequired &&
            transfer.pickupPlaces.length > 0 &&
            !pickupPlaceId;
          const dropoffBlocked =
            transfer.dropoffRequired &&
            transfer.dropoffPlaces.length > 0 &&
            !dropoffPlaceId;
          const cannotCheckout =
            Boolean(guestError) || pickupBlocked || dropoffBlocked;
          const readyForCheckout =
            isSelected && !cannotCheckout && subtotal >= 0.005;
          const passengers = passengersForRate(guestQty, pricingCategories, option);
          const legacyGuests = legacyGuestsFromQuantities(guestQty, pricingCategories);
          const checkoutHref = buildTourCheckoutHref(
            lang,
            tour,
            tourBookingDateToCheckoutDate(selectedDateStr),
            legacyGuests,
            {
              passengers,
              couponCode: isSelected ? appliedCoupon?.code : undefined,
              optionId: optionId,
              time: timeEntry?.label || selectedTime,
              startTimeId:
                timeEntry?.startTimeId ??
                (slot as { start_time_id?: string | number } | null)?.start_time_id,
              pickupPlaceId: pickupPlaceId ?? undefined,
              dropoffPlaceId: dropoffPlaceId ?? undefined,
              subtotalCents: Math.round(subtotal * 100),
            },
          );

          return (
            <article
              key={idKey}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedOptionId(optionId)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelectedOptionId(optionId);
                }
              }}
              className={`flex h-full min-h-0 cursor-pointer flex-col rounded-2xl border bg-white p-5 shadow-[0_2px_12px_rgba(0,0,0,0.06)] transition-[border-color,box-shadow,transform] duration-200 sm:p-6 ${options.length === 1 ? "md:col-span-2 md:max-w-2xl md:mx-auto md:w-full" : ""
                } ${isSelected
                  ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/15 shadow-[0_8px_28px_rgba(0,0,0,0.08)]"
                  : "border-zinc-200/90 hover:border-zinc-300 hover:shadow-[0_6px_20px_rgba(0,0,0,0.07)]"
                }`}
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-[15px] font-bold leading-snug text-zinc-900">
                  {String(option.name ?? option.title ?? ui.tourOptionFallback)}
                </h3>
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${isSelected
                    ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                    : "border-zinc-300 bg-white"
                    }`}
                  aria-hidden
                >
                  {isSelected ? <Check size={14} strokeWidth={3} /> : null}
                </span>
              </div>

              <div className="mt-4 space-y-2.5 text-[13px] text-zinc-600">
                {option.duration ? (
                  <p className="flex items-center gap-2">
                    <Clock size={16} className="shrink-0 text-zinc-500" />
                    {ui.durationPrefix} {String(option.duration)}
                  </p>
                ) : null}
                <p className="flex items-center gap-2">
                  <Users size={16} className="shrink-0 text-zinc-500" />
                  {guestLines.map((row) => `${row.quantity} ${row.title}`).join(", ") ||
                    ui.oneGuest}
                  {limits.min > 1
                    ? ui.minGuestsSuffix.replace("{min}", String(limits.min))
                    : ""}
                  {limits.max < 50
                    ? ui.maxGuestsSuffix.replace("{max}", String(limits.max))
                    : ""}
                </p>
                <p className="flex items-center gap-2">
                  <ShieldCheck size={16} className="shrink-0 text-zinc-500" />
                  {ui.cancelFreeShort}
                </p>
                {tour.location ? (
                  <p className="flex items-center gap-2">
                    <MapPin size={16} className="shrink-0 text-zinc-500" />
                    {tour.location}
                  </p>
                ) : null}
              </div>

              {timesList.length > 0 ? (
                <div className="mt-5 flex-1 border-t border-zinc-100 pt-5">
                  <p className="text-[13px] font-bold text-zinc-900">
                    {singleTime ? ui.startingTimeSingle : ui.startingTimeSelect}
                  </p>
                  <p className="mt-1 text-[12px] text-zinc-500">
                    {formatDisplayDate(selectedDateStr, lang)}
                  </p>
                  {singleTime ? (
                    <p className="mt-3 text-sm font-semibold text-zinc-900">
                      {timesList[0]?.label ?? selectedTime}
                    </p>
                  ) : (
                    <div className="mt-3 w-full" onClick={(e) => e.stopPropagation()}>
                      <TourStartingTimePicker
                        value={selectedTime}
                        choices={timesList}
                        ariaLabel={ui.startingTimeAria}
                        onChange={(next) =>
                          setTimesByOption((prev) => ({
                            ...prev,
                            [idKey]: next,
                          }))
                        }
                      />
                    </div>
                  )}
                </div>
              ) : null}

              {transfer.pickupRequired && transfer.pickupPlaces.length > 0 ? (
                <div
                  className="mt-5 border-t border-zinc-100 pt-5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <PickupPlaceSelect
                    label={ui.pickupLocation}
                    required
                    places={transfer.pickupPlaces}
                    value={pickupPlaceId}
                    placeholder={ui.pickupPlaceholder}
                    searchPlaceholder={ui.pickupSearch}
                    emptyListHint={ui.placeSearchHint}
                    noResultsHint={ui.placeSearchNoResults}
                    onChange={(placeId) =>
                      setPickupByOption((prev) => ({ ...prev, [idKey]: placeId }))
                    }
                  />
                </div>
              ) : null}

              {transfer.dropoffRequired && transfer.dropoffPlaces.length > 0 ? (
                <div
                  className="mt-5 border-t border-zinc-100 pt-5"
                  onClick={(e) => e.stopPropagation()}
                >
                  <PickupPlaceSelect
                    label={ui.dropoffLocation}
                    required
                    places={transfer.dropoffPlaces}
                    value={dropoffPlaceId}
                    placeholder={ui.dropoffPlaceholder}
                    searchPlaceholder={ui.dropoffSearch}
                    emptyListHint={ui.placeSearchHint}
                    noResultsHint={ui.placeSearchNoResults}
                    onChange={(placeId) =>
                      setDropoffByOption((prev) => ({ ...prev, [idKey]: placeId }))
                    }
                  />
                </div>
              ) : null}

              <div className="mt-5 border-t border-zinc-100 pt-5">
                {discountCents > 0 ? (
                  <>
                    <p className="text-sm text-zinc-500 line-through">
                      ${subtotal.toFixed(2)}
                    </p>
                    <p className="text-xl font-bold text-zinc-900">
                      {formatCouponMoney(totalCents, currency)}
                    </p>
                  </>
                ) : (
                  <p className="text-xl font-bold text-zinc-900">
                    ${subtotal.toFixed(2)}
                  </p>
                )}
                <p className="mt-0.5 text-[12.5px] text-zinc-500">
                  {guestLines
                    .map((row) => `${row.title} × ${row.quantity} ($${row.total.toFixed(2)})`)
                    .join(" · ")}
                </p>
                <p className="text-[12px] text-zinc-400">{ui.taxesIncluded}</p>
              </div>

              <div className="mt-auto pt-5">
                {readyForCheckout ? (
                  <Link
                    href={checkoutHref}
                    className="flex h-12 w-full items-center justify-center rounded-full bg-[var(--accent)] text-[14px] font-bold text-white shadow-sm transition hover:opacity-95 active:scale-[0.99]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {ui.continueCheckout}
                  </Link>
                ) : cannotCheckout ? (
                  <p className="rounded-xl bg-amber-50 px-4 py-3 text-center text-[13px] font-medium text-amber-800">
                    {pickupBlocked
                      ? ui.choosePickup
                      : dropoffBlocked
                        ? ui.chooseDropoff
                        : guestError
                          ? `${guestError} ${ui.adjustGuestsSidebar}`
                          : d.bookingUnavailable}
                  </p>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedOptionId(optionId);
                    }}
                    className="h-12 w-full rounded-full border-2 border-[var(--accent)] bg-white text-[14px] font-semibold text-[var(--accent)] transition hover:bg-[var(--accent)]/5 active:scale-[0.99]"
                  >
                    {ui.selectOption}
                  </button>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
