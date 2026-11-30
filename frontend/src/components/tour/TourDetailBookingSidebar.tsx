"use client";

import { useMemo, useState } from "react";
import { CheckCircle2, ChevronDown, Loader2, Minus, Plus, Users } from "lucide-react";
import { SearchDatePicker } from "@/components/SearchDatePicker";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { siteHeaderOffset } from "@/lib/site-header-offset";
import { cn } from "@/lib/utils";
import {
  appliedOrderTotals,
  categoryKey,
  categorySubtitle,
  categoryUnitPrice,
  isUnitPricedTour,
  lineItemsFromGuests,
} from "@/utils/pricingCategories";
import { formatCouponMoney } from "@/components/tour-details/tour-coupon-apply";
import { checkoutCurrencyCode } from "@/lib/currency";
import ListedPrice from "@/components/common/listed-price";
import { productDiscountCentsForSubtotal } from "@/utils/tourPublic";
import TourCouponApply from "@/components/tour-details/tour-coupon-apply";
import { useTourDetailBooking, type AppliedCoupon } from "./TourDetailBookingContext";

export default function TourDetailBookingSidebar() {
  const {
    lang,
    d,
    tour,
    apiTour,
    currencyLabel,
    fromBokun,
    categories,
    availabilityLoading,
    guestQty,
    setGuestQty,
    tourDate,
    setTourDate,
    selectedDateStr,
    limits,
    livePrices,
    bookingHint,
    setBookingHint,
    appliedCoupon,
    setAppliedCoupon,
    selectedOptionId,
    passengersForCoupon,
    totalSelected,
    isCalendarDayDisabled,
    fromTransportSearch,
    transportFrom,
    transportTo,
  } = useTourDetailBooking();

  const ui = d.bookingUi;
  const bookingStepsHint = fromTransportSearch ? ui.stepsHintTransport : ui.stepsHint;
  const datePickerHint = fromTransportSearch ? ui.dateHintTransport : ui.dateHint;

  const [guestPickerOpen, setGuestPickerOpen] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);

  const defaultCategory =
    categories.find((category) => category.defaultCategory) ||
    categories.find(
      (category) =>
        String(category.ticketCategory || "").toUpperCase() === "ADULT",
    ) ||
    categories[0];

  const displayPrice = defaultCategory
    ? categoryUnitPrice(defaultCategory, livePrices, apiTour)
    : tour.price;

  const priceUnitLabel = isUnitPricedTour(categories)
    ? d.perVehicle
    : d.perPerson;

  const guestSummary = useMemo(() => {
    const parts = categories
      .map((category) => {
        const qty = guestQty[categoryKey(category)] ?? 0;
        if (qty <= 0) return null;
        const title = String(category.title || category.ticketCategory || ui.guestsFallback);
        return `${title} x ${qty}`;
      })
      .filter(Boolean);
    return parts.length > 0 ? parts.join(", ") : categories[0]?.title ?? ui.guestsFallback;
  }, [categories, guestQty, ui.guestsFallback]);

  const guestLines = useMemo(
    () => lineItemsFromGuests(guestQty, categories, livePrices, apiTour),
    [guestQty, categories, livePrices, apiTour],
  );

  const subtotal = guestLines.reduce((sum, row) => sum + row.total, 0);
  const currency = checkoutCurrencyCode(String(apiTour.currency ?? ""));
  const { productDiscountCents, couponDiscountCents, totalCents, showDiscount } =
    appliedOrderTotals(apiTour, appliedCoupon, Math.round(subtotal * 100));
  const fromOriginalCents = Math.round(Number(displayPrice || 0) * 100);
  const fromDiscountCents = productDiscountCentsForSubtotal(apiTour, fromOriginalCents);
  const fromSale = (fromOriginalCents - fromDiscountCents) / 100;

  function adjustCategory(key: string, delta: number) {
    setGuestQty((prev) => {
      const current = Number(prev[key] ?? 0);
      const nextQty = Math.max(0, current + delta);
      const updated = { ...prev, [key]: nextQty };
      const nextTotal =
        Object.values(updated).reduce((s, v) => s + Number(v || 0), 0);

      if (nextTotal < limits.min || nextTotal > limits.max) {
        return prev;
      }

      if (nextTotal === 0) {
        const category = categories.find((c) => categoryKey(c) === key);
        if (category?.defaultCategory) {
          return prev;
        }
      }

      return updated;
    });
  }

  const showGuestLimitsHint =
    limits.min > 1 || (limits.max < 50 && limits.max > 0);

  const fieldShell =
    "h-11 rounded-lg border border-zinc-200/90 bg-zinc-50/40 shadow-sm transition-[color,box-shadow,border-color,background-color] hover:border-zinc-300 hover:bg-white focus-within:border-zinc-300 focus-within:bg-white focus-within:ring-2 focus-within:ring-zinc-950/10";

  return (
    <aside
      className={cn(
        "w-full",
        "lg:sticky lg:flex lg:h-[calc(100dvh-var(--site-header-offset))] lg:items-center",
        siteHeaderOffset.stickyTop,
      )}
    >
      <div className="w-full rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-[0_8px_30px_rgba(0,0,0,0.06)] ring-1 ring-zinc-950/[0.04] sm:p-6">
        <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
          {d.fromPrice}
        </p>
        <div className="mt-1 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
          <ListedPrice
            price={fromDiscountCents > 0 ? fromSale : displayPrice}
            originalPrice={fromDiscountCents > 0 ? displayPrice : undefined}
            currency={currencyLabel}
            className="text-2xl font-bold leading-none tracking-tight text-zinc-950"
            showPercent={false}
          />
          <span className="text-xs font-medium text-zinc-500">{priceUnitLabel}</span>
        </div>

        <div className="mt-5 space-y-2.5">
          <Popover open={guestPickerOpen} onOpenChange={setGuestPickerOpen}>
            <PopoverTrigger asChild>
              <button
                type="button"
                id="tour-guest-picker-trigger"
                className={cn(
                  "flex w-full items-center gap-2.5 px-3 text-left",
                  fieldShell,
                  guestPickerOpen && "border-zinc-300 bg-white ring-2 ring-zinc-950/10",
                )}
                aria-expanded={guestPickerOpen}
                aria-haspopup="dialog"
              >
                <span
                  className="flex size-8 shrink-0 items-center justify-center rounded-md border border-zinc-200/80 bg-zinc-50 text-zinc-600"
                  aria-hidden
                >
                  <Users className="size-4" />
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-zinc-900">
                  {guestSummary}
                </span>
                <ChevronDown
                  className={cn(
                    "size-3.5 shrink-0 text-zinc-400 transition-transform duration-200 ease-out",
                    guestPickerOpen && "rotate-180",
                  )}
                  aria-hidden
                />
              </button>
            </PopoverTrigger>
            <PopoverContent
              id="tour-guest-picker-panel"
              align="start"
              sideOffset={6}
              className="w-[var(--radix-popover-trigger-width)] max-h-[min(70vh,26rem)] overflow-hidden rounded-xl border border-zinc-200/90 p-0 shadow-xl shadow-zinc-900/10 ring-1 ring-zinc-950/5"
            >
              <ul className="max-h-[min(48vh,18rem)] divide-y divide-zinc-100 overflow-y-auto">
                {categories.map((category) => {
                  const key = categoryKey(category);
                  const qty = guestQty[key] ?? 0;
                  const subtitle = categorySubtitle(category);
                  const nextTotalIfIncrease = totalSelected + 1;
                  const canIncrease = nextTotalIfIncrease <= limits.max;
                  const canDecrease =
                    qty > 0 && totalSelected - 1 >= limits.min;

                  return (
                    <li
                      key={key}
                      className="flex items-center justify-between gap-2 px-3 py-2.5"
                    >
                      <div className="min-w-0 pr-1">
                        <p className="text-[13px] font-semibold leading-snug text-zinc-900">
                          {category.title || category.ticketCategory}
                        </p>
                        {subtitle ? (
                          <p className="mt-0.5 text-[11px] leading-snug text-zinc-500">
                            {subtitle}
                          </p>
                        ) : null}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          aria-label={d.decrease}
                          onClick={() => adjustCategory(key, -1)}
                          disabled={!canDecrease}
                          className="flex size-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 shadow-sm transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Minus className="size-3.5" aria-hidden />
                        </button>
                        <span
                          className="min-w-[1.1rem] text-center text-xs font-semibold tabular-nums text-zinc-900"
                          aria-live="polite"
                        >
                          {qty}
                        </span>
                        <button
                          type="button"
                          aria-label={d.increase}
                          onClick={() => adjustCategory(key, 1)}
                          disabled={!canIncrease}
                          className="flex size-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-700 shadow-sm transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-30"
                        >
                          <Plus className="size-3.5" aria-hidden />
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>

              <div className="border-t border-zinc-100 bg-zinc-50/60 px-3 py-3">
                {showGuestLimitsHint ? (
                  <p className="text-[11px] leading-snug text-zinc-500">
                    {[
                      limits.min > 1 ? `Minimum ${limits.min}` : null,
                      limits.max < 50 ? `maximum ${limits.max} per booking` : null,
                    ]
                      .filter(Boolean)
                      .join(", ")
                      .replace(/^maximum/, "Maximum")}
                    .
                  </p>
                ) : null}
                <Button
                  type="button"
                  size="sm"
                  className="mt-2.5 h-10 w-full rounded-lg text-sm font-semibold"
                  onClick={() => setGuestPickerOpen(false)}
                >
                  {d.continue}
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {fromTransportSearch && (transportFrom || transportTo) ? (
            <p className="mb-2 text-[11px] leading-snug text-zinc-600">
              {transportFrom ? (
                <span>
                  <span className="font-semibold text-zinc-800">From:</span>{" "}
                  {transportFrom}
                </span>
              ) : null}
              {transportFrom && transportTo ? " · " : null}
              {transportTo ? (
                <span>
                  <span className="font-semibold text-zinc-800">To:</span>{" "}
                  {transportTo}
                </span>
              ) : null}
            </p>
          ) : null}

          <div className="relative">
            <SearchDatePicker
              label={d.selectDate}
              value={tourDate}
              variant="premium"
              numberOfMonths={1}
              onChange={(date) => {
                setTourDate(date);
                if (date) setBookingHint(null);
              }}
              lang={lang}
              layout="compact"
              valuePlaceholder={d.selectDate}
              showTime={false}
              confirmLabel={d.continue}
              open={datePickerOpen}
              onOpenChange={setDatePickerOpen}
              onClear={() => setTourDate(undefined)}
              isDayDisabled={isCalendarDayDisabled}
              openActiveClassName="border-zinc-300 bg-white ring-2 ring-zinc-950/10"
              className={cn(
                "h-12 min-h-12 w-full px-3.5 text-left text-sm",
                fieldShell,
                bookingHint
                  ? "border-amber-400/80 text-zinc-900 ring-2 ring-amber-400/25"
                  : tourDate || datePickerOpen
                    ? "border-zinc-300 bg-white text-zinc-900"
                    : "text-zinc-600",
                fromBokun && availabilityLoading && "pr-10",
              )}
            />
            {fromBokun && availabilityLoading ? (
              <Loader2
                className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 animate-spin text-zinc-400"
                aria-hidden
              />
            ) : null}
          </div>
        </div>
        {fromBokun && availabilityLoading ? (
          <p className="mt-1.5 text-[11px] text-zinc-500" role="status">
            {d.checkingAvailability}
          </p>
        ) : null}
        {bookingHint ? (
          <p className="mt-1.5 text-[11px] font-medium text-amber-700" role="status">
            {bookingHint}
          </p>
        ) : null}

        {selectedDateStr ? (
          <>
            <div className="mt-4 rounded-xl border border-zinc-200/80 bg-zinc-50/50 p-4 shadow-sm ring-1 ring-zinc-950/[0.03]">
              {guestLines.map((row, index) => (
                <div
                  key={categoryKey(row)}
                  className={`flex items-center justify-between text-xs text-zinc-600 ${index > 0 ? "mt-1.5" : ""
                    }`}
                >
                  <span>
                    {row.title} x {row.quantity}
                  </span>
                  <span className="font-medium tabular-nums">
                    ${row.total.toFixed(2)}
                  </span>
                </div>
              ))}
              {productDiscountCents > 0 ? (
                <div className="mt-1.5 flex items-center justify-between text-xs font-medium text-emerald-600">
                  <span>Discount</span>
                  <span>-{formatCouponMoney(productDiscountCents, currency)}</span>
                </div>
              ) : null}
              {couponDiscountCents > 0 && appliedCoupon ? (
                <div className="mt-1.5 flex items-center justify-between text-xs font-medium text-emerald-600">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>-{formatCouponMoney(couponDiscountCents, currency)}</span>
                </div>
              ) : null}
              <div className="mt-2 flex items-center justify-between border-t border-zinc-200/80 pt-2 text-sm font-bold text-zinc-900">
                <span>Total</span>
                <span className="text-[var(--accent)]">
                  {showDiscount
                    ? formatCouponMoney(totalCents, currency)
                    : `$${subtotal.toFixed(2)}`}
                </span>
              </div>
            </div>

            <div className="mt-3">
              <TourCouponApply
                tourId={tour.id}
                tourOptionId={selectedOptionId}
                tourDate={selectedDateStr}
                passengers={passengersForCoupon}
                appliedCoupon={appliedCoupon}
                onApplied={(result) => setAppliedCoupon(result as AppliedCoupon)}
                onRemoved={() => setAppliedCoupon(null)}
                disabled={!selectedOptionId}
                compact
              />
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
              {bookingStepsHint}
            </p>
          </>
        ) : (
          <p className="mt-3 text-[11px] text-zinc-500">
            {datePickerHint}
          </p>
        )}

        <div className="mt-4 space-y-3 border-t border-zinc-100 pt-4">
          <TrustLine title={d.freeCancellation} body={d.freeCancellationBody} />
          <TrustLine title={d.reserveNowPayLater} body={d.reserveNowPayLaterBody} />
        </div>
      </div>
    </aside>
  );
}

function TrustLine({ title, body }: { title: string; body: string }) {
  return (
    <div className="flex items-start gap-2">
      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-emerald-500" aria-hidden />
      <div>
        <p className="text-xs font-semibold text-zinc-900">{title}</p>
        <p className="mt-0.5 text-[11px] leading-relaxed text-zinc-500">{body}</p>
      </div>
    </div>
  );
}
