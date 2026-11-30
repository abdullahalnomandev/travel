'use client';

import {
  IconArrowNarrowRight,
  IconCalendar,
  IconChevronDown,
  IconChevronLeft,
  IconChevronRight,
  IconChevronUp,
  IconCircleCheck,
  IconInfoCircle,
  IconMinus,
  IconPlus,
  IconUsers
} from '@tabler/icons-react';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  categoryKey,
  categorySubtitle,
  categoryUnitPrice,
  clampGuestsToLimits,
  appliedOrderTotals,
  getTourPricingCategories,
  guestLimits,
  guestsSummary,
  guestsToPassengers,
  initialGuestQuantities,
  lineItemsFromGuests,
  livePricesFromSlot,
  totalGuestQuantity,
} from '@/utils/pricingCategories';
import TourCouponApply, { formatCouponMoney } from './tour-coupon-apply';

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];

function stripTime(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function buildMonthGrid(year, month) {
  const firstOfMonth = new Date(year, month, 1);
  const startOffset = firstOfMonth.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  return cells;
}

export default function TourDetailsBookingRight({
  tour,
  setIsDatePicked,
  onBookingChange,
  selectedOptionId,
  appliedCoupon,
  onCouponApplied,
  onCouponRemoved,
  availability,
  availabilityLoading,
}) {
  const guestsRef = useRef(null);
  const fromBokun = Boolean(tour?.from_bokun);
  const selectedOption = (tour?.options || []).find((opt) => String(opt.id) === String(selectedOptionId));
  const pricingCategories = useMemo(() => getTourPricingCategories(tour), [tour]);

  const [date, setDate] = useState('');
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [guests, setGuests] = useState(() => initialGuestQuantities(pricingCategories));

  const [calendarOpen, setCalendarOpen] = useState(false);
  const [viewDate, setViewDate] = useState(() => stripTime(new Date()));

  const livePrices = useMemo(() => {
    if (!fromBokun || !date) return null;
    const slots = (availability?.slots || []).filter((slot) => slot.date === date);
    const rateId = selectedOption?.bokun_rate_id;
    const slot = slots.find((item) => rateId && (item.prices?.[rateId] || item.prices?.[String(rateId)])) || slots[0];
    return livePricesFromSlot(slot, rateId);
  }, [fromBokun, date, availability, selectedOption]);

  const defaultCategory = pricingCategories.find((category) => category.defaultCategory)
    || pricingCategories.find((category) => String(category.ticketCategory || '').toUpperCase() === 'ADULT')
    || pricingCategories[0];
  const fromPrice = categoryUnitPrice(defaultCategory, livePrices, tour);
  const guestLines = useMemo(
    () => lineItemsFromGuests(guests, pricingCategories, livePrices, tour),
    [guests, pricingCategories, livePrices, tour]
  );
  const passengers = useMemo(
    () => guestsToPassengers(guests, pricingCategories),
    [guests, pricingCategories]
  );
  const availableDateSet = useMemo(() => {
    const dates = fromBokun ? (availability?.dates || []) : (tour?.available_dates || []);
    return new Set(dates.map((d) => String(d).slice(0, 10)));
  }, [fromBokun, availability?.dates, tour?.available_dates]);
  const hasAvailabilityRules = fromBokun ? true : availableDateSet.size > 0;

  const todayStripped = useMemo(() => stripTime(new Date()), []);
  const today = todayStripped.toISOString().split('T')[0];

  const totalGuests = totalGuestQuantity(guests);
  const dateSlots = useMemo(
    () => (availability?.slots || []).filter((slot) => slot.date === date),
    [availability, date]
  );
  const limits = useMemo(
    () => guestLimits({
      option: selectedOption,
      tour,
      dateSlots: fromBokun ? dateSlots : [],
    }),
    [selectedOption, tour, fromBokun, dateSlots]
  );

  useEffect(() => {
    setGuests(initialGuestQuantities(getTourPricingCategories(tour)));
  }, [tour?.id]);

  useEffect(() => {
    if (!date) return;

    setGuests((prev) => {
      const next = clampGuestsToLimits(prev, pricingCategories, limits);
      if (JSON.stringify(next) === JSON.stringify(prev)) {
        return prev;
      }
      onBookingChange?.({ date, guests: next });
      return next;
    });
  }, [date, limits.min, limits.max, pricingCategories, selectedOptionId]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (guestsRef.current && !guestsRef.current.contains(e.target)) {
        setGuestsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!calendarOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setCalendarOpen(false);
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [calendarOpen]);

  const openDatePicker = () => {
    const base = date ? new Date(`${date}T00:00:00`) : todayStripped;
    setViewDate(new Date(base.getFullYear(), base.getMonth(), 1));
    setCalendarOpen(true);
  };

  const closeDatePicker = () => setCalendarOpen(false);

  const toDateValue = (d) => {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };

  const handlePickDay = (d) => {
    if (!d || stripTime(d) < todayStripped) return;
    const value = toDateValue(d);
    if (hasAvailabilityRules && !availableDateSet.has(value)) return;
    setDate(value);
    setIsDatePicked?.(true);
    onBookingChange?.({ date: value, guests });
    setCalendarOpen(false);
  };

  const goPrevMonth = () => {
    setViewDate((prev) => {
      const next = new Date(prev.getFullYear(), prev.getMonth() - 1, 1);
      const floor = new Date(todayStripped.getFullYear(), todayStripped.getMonth(), 1);
      return next < floor ? floor : next;
    });
  };

  const goNextMonth = () => {
    setViewDate((prev) => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const isPrevDisabled =
    viewDate.getFullYear() === todayStripped.getFullYear() &&
    viewDate.getMonth() === todayStripped.getMonth();

  const secondViewDate = useMemo(
    () => new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1),
    [viewDate]
  );

  const monthGrid = useMemo(
    () => buildMonthGrid(viewDate.getFullYear(), viewDate.getMonth()),
    [viewDate]
  );

  const secondMonthGrid = useMemo(
    () => buildMonthGrid(secondViewDate.getFullYear(), secondViewDate.getMonth()),
    [secondViewDate]
  );

  const selectedDateValue = date ? new Date(`${date}T00:00:00`) : null;
  const isAvailabilityLoading = fromBokun && Boolean(availabilityLoading);

  const renderMonthSkeleton = (monthDate, grid) => (
    <div className="w-full" aria-hidden="true">
      <p className="mb-3 text-center text-[14px] font-semibold text-[#111111]">
        {monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
      </p>

      <div className="mb-2 grid grid-cols-7 gap-y-1">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="flex h-8 items-center justify-center text-[11px] font-semibold text-[#999999]"
          >
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {grid.map((d, idx) => (
          <div key={d ? d.toISOString() : `blank-${idx}`} className="flex items-center justify-center">
            {d ? (
              <span
                className="calendar-skeleton h-10 w-10 rounded-full"
                style={{ animationDelay: `${(idx % 7) * 60}ms` }}
              />
            ) : (
              <div className="h-10 w-10" />
            )}
          </div>
        ))}
      </div>
    </div>
  );

  const renderMonth = (monthDate, grid) => (
    <div className="w-full">
      <p className="mb-3 text-center text-[14px] font-semibold text-[#111111]">
        {monthDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
      </p>

      <div className="mb-2 grid grid-cols-7 gap-y-1">
        {WEEKDAYS.map((wd) => (
          <div
            key={wd}
            className="flex h-8 items-center justify-center text-[11px] font-semibold text-[#999999]"
          >
            {wd}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-y-1">
        {grid.map((d, idx) => {
          if (!d) return <div key={`blank-${idx}`} className="h-10 w-10" />;

          const disabled = stripTime(d) < todayStripped
            || (hasAvailabilityRules && !availableDateSet.has(toDateValue(d)));
          const isSelected =
            selectedDateValue && stripTime(d).getTime() === stripTime(selectedDateValue).getTime();
          const isToday = stripTime(d).getTime() === todayStripped.getTime();

          return (
            <div key={d.toISOString()} className="flex items-center justify-center">
              <button
                type="button"
                onClick={() => handlePickDay(d)}
                disabled={disabled}
                className={`flex h-10 w-10 items-center justify-center rounded-full text-[13px] font-semibold transition
                  ${isSelected ? 'bg-primary text-white' : 'text-[#111111] hover:bg-primary/10 hover:text-primary'}
                  ${disabled ? 'cursor-not-allowed text-[#cccccc] hover:bg-transparent hover:text-[#cccccc]' : ''}
                  ${isToday && !isSelected ? 'ring-1 ring-primary/50' : ''}
                `}
              >
                {d.getDate()}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  const formatDate = (dateValue) => {
    if (!dateValue) return 'Select date';
    const [year, month, day] = dateValue.split('-');
    return new Date(Number(year), Number(month) - 1, Number(day)).toLocaleDateString(
      'en-US',
      { month: 'short', day: 'numeric', year: 'numeric' }
    );
  };

  const updateGuest = (key, delta) => {
    setGuests((prev) => {
      const current = Number(prev[key] || 0);
      const nextQty = Math.max(0, current + delta);
      const updated = { ...prev, [key]: nextQty };
      const nextTotal = totalGuestQuantity(updated);

      if (nextTotal < limits.min || nextTotal > limits.max) {
        return prev;
      }

      if (date) {
        onBookingChange?.({ date, guests: updated });
      }
      return updated;
    });
  };

  const summaryLabel = useMemo(
    () => guestsSummary(guests, pricingCategories),
    [guests, pricingCategories]
  );

  const totalPrice = useMemo(
    () => guestLines.reduce((sum, row) => sum + row.total, 0),
    [guestLines]
  );

  const currency = tour?.currency || 'USD';
  const liveSubtotalCents = Math.round(totalPrice * 100);
  const { productDiscountCents, couponDiscountCents, totalCents: finalTotalCents, showDiscount } = appliedOrderTotals(
    tour,
    appliedCoupon,
    liveSubtotalCents
  );

  return (
    <div className="px-0 md:px-0">
      <aside className="w-full rounded-[24px] p-6 shadow-[0_0px_35px_rgba(0,0,0,0.06)] border border-primary/50">
        {/* Price */}
        <div className="mb-4">
          <p className="text-[13px] text-[#777777]">From</p>
          <p className="text-[26px] font-bold leading-none text-[#111111]">
            ${Number(fromPrice || 0).toFixed(2)}
            <span className="ml-1.5 text-[14px] font-semibold text-[#777777]">
              per {(defaultCategory?.title || 'guest').toLowerCase()}
            </span>
          </p>
        </div>

        {/* Guests dropdown */}
        <div ref={guestsRef} className="relative mb-3">
          <button
            type="button"
            onClick={() => setGuestsOpen((p) => !p)}
            className="flex h-[52px] w-full items-center justify-between rounded-full border border-[#eeeeee] bg-white px-5 text-left text-[13px] font-semibold text-[#111111] outline-none transition focus:border-primary"
          >
            <span className="flex items-center gap-2.5">
              <IconUsers size={17} stroke={2} className="text-primary" />
              {summaryLabel}
            </span>
            {guestsOpen ? (
              <IconChevronUp size={17} stroke={2} className="text-[#777777]" />
            ) : (
              <IconChevronDown size={17} stroke={2} className="text-[#777777]" />
            )}
          </button>

          {guestsOpen && (
            <div className="absolute left-0 top-full z-30 mt-2 w-full rounded-2xl border border-[#eeeeee] bg-white p-5 shadow-2xl">
              {pricingCategories.map((category, index) => {
                const key = categoryKey(category);
                const quantity = Number(guests[key] || 0);
                const subtitle = categorySubtitle(category);
                const canDecrease = quantity > 0 && totalGuests > limits.min;
                const canIncrease = totalGuests < limits.max;

                return (
                  <div
                    key={key}
                    className={`flex items-center justify-between ${index > 0 ? 'mt-4 border-t border-[#f0f0f0] pt-4' : ''}`}
                  >
                    <div>
                      <p className="text-[14px] font-semibold text-[#111111]">{category.title}</p>
                      {subtitle && (
                        <p className="text-[12px] text-[#888888]">{subtitle}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => updateGuest(key, -1)}
                        disabled={!canDecrease}
                        aria-label={`Decrease ${category.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#dddddd] text-[#555555] transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <IconMinus size={14} stroke={2} />
                      </button>
                      <span className="w-5 text-center text-[14px] font-semibold text-[#111111]">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateGuest(key, 1)}
                        disabled={!canIncrease}
                        aria-label={`Increase ${category.title}`}
                        className="flex h-8 w-8 items-center justify-center rounded-full border border-[#dddddd] text-[#555555] transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <IconPlus size={14} stroke={2} />
                      </button>
                    </div>
                  </div>
                );
              })}

              {(limits.min > 1 || limits.max < 50) && (
                <p className="mt-4 text-[12px] text-[#888888]">
                  {[
                    limits.min > 1 ? `Minimum ${limits.min}` : null,
                    limits.max < 50 ? `maximum ${limits.max} per booking` : null,
                  ].filter(Boolean).join(', ').replace(/^maximum/, 'Maximum')}
                  .
                </p>
              )}

              <button
                type="button"
                onClick={() => setGuestsOpen(false)}
                className="mt-5 w-full rounded-full button-gradient py-3 text-[14px] font-semibold text-white transition hover:opacity-90"
              >
                Continue
              </button>
            </div>
          )}
        </div>

        {/* Date */}
        <div className="relative mb-6">
          <IconCalendar
            size={17}
            stroke={2}
            className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-primary"
          />

          <button
            type="button"
            onClick={openDatePicker}
            className={`flex h-[52px] w-full items-center rounded-full border border-[#eeeeee] bg-white pl-11 pr-5 text-left text-[13px] font-semibold outline-none transition focus:border-primary ${date ? 'text-[#111111]' : 'text-[#999999]'
              }`}
          >
            {formatDate(date)}
          </button>

          {isAvailabilityLoading ? (
            <span
              className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-primary/20 border-t-primary"
              aria-hidden="true"
            />
          ) : (
            <IconChevronDown
              size={17}
              stroke={2}
              className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-[#777777]"
            />
          )}
        </div>
        {isAvailabilityLoading && (
          <p className="-mt-4 mb-5 text-[#888888] flex items-center gap-2 px-2 text-[12px]" role="status">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
            </span>
            Checking live availability…
          </p>
        )}

        <div>
          {date && (
            <div className="mb-5 rounded-2xl border border-[#eeeeee] bg-[#fafafa] p-4">
              {guestLines.map((row, index) => (
                <div
                  key={categoryKey(row)}
                  className={`flex items-center justify-between text-sm text-[#555555] ${index > 0 ? 'mt-2' : ''}`}
                >
                  <span>{row.title} x {row.quantity}</span>
                  <span>${row.total.toFixed(2)}</span>
                </div>
              ))}
              {productDiscountCents > 0 && (
                <div className="mt-2 flex items-center justify-between text-sm font-medium text-emerald-600">
                  <span>Discount</span>
                  <span>-{formatCouponMoney(productDiscountCents, currency)}</span>
                </div>
              )}
              {couponDiscountCents > 0 && appliedCoupon && (
                <div className="mt-2 flex items-center justify-between text-sm font-medium text-emerald-600">
                  <span>Coupon ({appliedCoupon.code})</span>
                  <span>-{formatCouponMoney(couponDiscountCents, currency)}</span>
                </div>
              )}
              <div className="mt-3 flex items-center justify-between border-t border-[#eeeeee] pt-3 text-base font-bold text-[#111111]">
                <span>Total</span>
                <span className="text-primary">
                  {showDiscount ? formatCouponMoney(finalTotalCents, currency) : `$${totalPrice.toFixed(2)}`}
                </span>
              </div>
            </div>
          )}

          {date && (
            <div className="mb-5">
              <TourCouponApply
                tourId={tour.id}
                tourOptionId={selectedOptionId}
                tourDate={date}
                passengers={passengers}
                appliedCoupon={appliedCoupon}
                onApplied={onCouponApplied}
                onRemoved={onCouponRemoved}
                disabled={!selectedOptionId}
              />
              {!selectedOptionId && (
                <p className="mt-2 text-xs text-[#888888]">Select a tour option below to apply a coupon.</p>
              )}
            </div>
          )}

          {
            !date &&
            <button
              type="button"
              onClick={openDatePicker}
              aria-busy={isAvailabilityLoading}
              className="flex w-full mb-5 items-center justify-center gap-2 rounded-full button-gradient py-3 text-[14px] font-semibold "
            >
              {isAvailabilityLoading ? (
                <>
                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent opacity-80" aria-hidden="true" />
                  Checking availability…
                </>
              ) : (
                <>
                  Check availability
                  <IconArrowNarrowRight size={18} stroke={2} />
                </>
              )}
            </button>
          }
        </div>

        {/* Info rows */}
        <div className="mb-6 space-y-4 border-t border-[#eeeeee] pt-5">
          <div className="flex items-start gap-3">
            <IconCircleCheck size={19} stroke={2} className="mt-0.5 shrink-0 text-emerald-500" />
            <div>
              <p className="text-[14px] font-semibold text-[#111111]">Free cancellation</p>
              <p className="mt-0.5 text-[12.5px] leading-[1.5] text-[#888888]">
                Cancel up to 24 hours in advance for a full refund
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <IconCircleCheck size={19} stroke={2} className="mt-0.5 shrink-0 text-emerald-500" />
            <div>
              <p className="flex items-center gap-1.5 text-[14px] font-semibold text-[#111111]">
                Reserve now &amp; pay later
                <IconInfoCircle size={14} stroke={2} className="text-[#999999]" />
              </p>
              <p className="mt-0.5 text-[12.5px] leading-[1.5] text-[#888888]">
                Keep your travel plans flexible — book your spot and pay nothing today
              </p>
            </div>
          </div>
        </div>


      </aside>

      {/* <TourDetailsBookingLastMinuteDeals /> */}

      {/* Calendar modal */}
      {calendarOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4"
          onClick={closeDatePicker}
        >
          <div
            className="w-full max-w-[640px] rounded-[24px] bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* <div className="mb-4 flex items-center justify-between">
              <p className="text-[15px] font-semibold text-[#111111]">Select date</p>
              <button
                type="button"
                onClick={closeDatePicker}
                aria-label="Close calendar"
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#777777] transition hover:bg-[#f5f5f5] hover:text-[#111111]"
              >
                <IconX size={18} stroke={2} />
              </button>
            </div> */}

            <div className="relative mb-4 flex items-center justify-between">
              <button
                type="button"
                onClick={goPrevMonth}
                disabled={isPrevDisabled || isAvailabilityLoading}
                aria-label="Previous month"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#eeeeee] text-[#555555] transition button-gradient  disabled:cursor-not-allowed disabled:opacity-30"
              >
                <IconChevronLeft size={16} stroke={2} />
              </button>

              {isAvailabilityLoading && (
                <div
                  className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-primary/20 bg-primary/5 px-3.5 py-1.5 text-[12px] font-semibold text-primary"
                  role="status"
                  aria-live="polite"
                >
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary/25 border-t-primary" aria-hidden="true" />
                  Checking live availability…
                </div>
              )}

              <button
                type="button"
                onClick={goNextMonth}
                disabled={isAvailabilityLoading}
                aria-label="Next month"
                className="flex h-8 w-8 items-center justify-center rounded-full border border-[#eeeeee] text-[#555555] transition hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-30"
              >
                <IconChevronRight size={16} stroke={2} />
              </button>
            </div>

            <div
              className="flex flex-col gap-6 sm:flex-row sm:gap-8"
              aria-busy={isAvailabilityLoading}
            >
              {isAvailabilityLoading ? (
                <>
                  {renderMonthSkeleton(viewDate, monthGrid)}
                  {renderMonthSkeleton(secondViewDate, secondMonthGrid)}
                </>
              ) : (
                <>
                  {renderMonth(viewDate, monthGrid)}
                  {renderMonth(secondViewDate, secondMonthGrid)}
                </>
              )}
            </div>

            <button
              type="button"
              onClick={closeDatePicker}
              className="mt-5 w-full rounded-full border border-[#eeeeee] py-3 text-[14px] font-semibold text-[#555555] transition hover:border-primary hover:text-primary"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}