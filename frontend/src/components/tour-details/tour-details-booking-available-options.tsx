'use client';

import { useState, useMemo, useEffect } from 'react';
import {
  IconClock,
  IconUsers,
  IconShieldCheck,
  IconMapPin,
  IconBook2,
  IconAlertCircle,
  IconCheck,
} from '@tabler/icons-react';
import Link from 'next/link';
import TourStartingTimePicker from '@/components/tour/TourStartingTimePicker';
import { formatCouponMoney } from './tour-coupon-apply';
import {
  encodePassengersParam,
  findAvailabilitySlot,
  getTourPricingCategories,
  guestLimitMessage,
  guestLimits,
  lineItemsFromGuests,
  livePricesFromSlot,
  flexiblePickupTimeChoices,
  needsFlexiblePickupTimes,
  optionAllowedStartTimeIds,
  passengersForRate,
  startTimeChoicesForOption,
  totalGuestQuantity,
  appliedOrderTotals,
} from '@/utils/pricingCategories';
import HtmlContent from '@/components/common/html-content';
import PickupPlaceSelect, { transferForRate } from '@/components/booking/PickupPlaceSelect';

const DEFAULT_TIMES = ['09:00 AM', '10:30 AM', '12:00 PM', '02:00 PM', '04:00 PM'];

function formatDisplayDate(dateString) {
  if (!dateString) return '';
  const date = new Date(`${dateString}T00:00:00`);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

function OptionCard({
  option,
  isSelected,
  selectedTime,
  onTimeChange,
  onSelect,
  tour,
  booking,
  appliedCoupon,
  pickupPlaceId,
  onPickupChange,
  availability,
  dateSlots,
}) {
  const pricingCategories = getTourPricingCategories(tour);
  const livePrices = option.livePrices || null;
  const guestLines = lineItemsFromGuests(booking?.guests, pricingCategories, livePrices, tour);
  const passengers = passengersForRate(booking?.guests, pricingCategories, option);
  const totalGuests = totalGuestQuantity(booking?.guests);
  const slot = findAvailabilitySlot(
    dateSlots,
    selectedTime,
    option.bokun_rate_id,
    optionAllowedStartTimeIds(option),
  );
  const limits = guestLimits({ option, slot, tour });
  const guestError = guestLimitMessage({ ...limits, total: totalGuests });
  const subtotalPrice = guestLines.reduce((sum, row) => sum + row.total, 0);
  const currency = tour?.currency || 'USD';
  const liveSubtotalCents = Math.round(subtotalPrice * 100);
  const { discountCents, totalCents: finalTotalCents } = appliedOrderTotals(
    tour,
    isSelected ? appliedCoupon : null,
    liveSubtotalCents
  );
  const times = option.times?.length ? option.times : DEFAULT_TIMES;
  const selected = times.find((time) => (time.value || time) === selectedTime) || times[0];
  const transfer = transferForRate(availability, option.bokun_rate_id);

  const checkoutParams = new URLSearchParams({
    option_id: String(option.id),
    date: booking.date,
    time: selected?.label || selectedTime,
  });

  if (passengers.length) {
    checkoutParams.set('passengers', encodePassengersParam(passengers));
  }

  if (selected?.startTimeId) {
    checkoutParams.set('start_time_id', String(selected.startTimeId));
  }

  if (isSelected && appliedCoupon?.code) {
    checkoutParams.set('coupon_code', appliedCoupon.code);
  }

  if (pickupPlaceId) {
    checkoutParams.set('pickup_place_id', String(pickupPlaceId));
    checkoutParams.set('dropoff_place_id', String(pickupPlaceId));
  }

  const checkoutHref = `/checkout/${tour.id}?${checkoutParams.toString()}`;
  const pickupBlocked = transfer.pickupRequired && !pickupPlaceId;

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(option.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(option.id);
        }
      }}
      aria-pressed={isSelected}
      className={`flex flex-1 cursor-pointer flex-col rounded-2xl border-2 p-5 transition sm:p-6 ${isSelected ? 'border-primary' : 'border-[#e5e5e5] hover:border-[#cccccc]'}`}
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-[15px] font-bold leading-snug text-[#111111]">{option.name}</h3>
        <span
          aria-hidden="true"
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 transition ${isSelected ? 'border-primary bg-primary text-white' : 'border-[#cccccc] bg-white'}`}
        >
          {isSelected && <IconCheck size={14} stroke={3} />}
        </span>
      </div>

      {option.description && (
        <HtmlContent
          html={option.description}
          className="mt-2 text-[13px] leading-[1.6] text-[#777777]"
        />
      )}

      <div className="mt-4 space-y-2.5">
        {option.duration && (
          <div className="flex items-center gap-2.5 text-[13px] text-[#333333]">
            <IconClock size={16} stroke={2} className="shrink-0 text-[#555555]" />
            <span>Duration: {option.duration}</span>
          </div>
        )}
        <div className="flex items-center gap-2.5 text-[13px] text-[#333333]">
          <IconUsers size={16} stroke={2} className="shrink-0 text-[#555555]" />
          <span>
            {guestLines.map((row) => `${row.quantity} ${row.title}`).join(', ') || '1 guest'}
            {limits.min > 1 ? ` · min ${limits.min}` : ''}
            {limits.max && limits.max < 50 ? ` · max ${limits.max}` : ''}
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-[13px] text-[#333333]">
          <IconShieldCheck size={16} stroke={2} className="shrink-0 text-[#555555]" />
          <span>Cancel for free up to 24 hours before</span>
        </div>
        {tour?.location && (
          <div className="flex items-center gap-2.5 text-[13px] text-[#333333]">
            <IconMapPin size={16} stroke={2} className="shrink-0 text-[#555555]" />
            <span>{tour.location}</span>
          </div>
        )}
      </div>

      <div className="mt-5 flex-1 border-t border-[#eeeeee] pt-5">
        <p className="text-[13px] font-bold text-[#111111]">Select a starting time</p>
        <p className="mt-1 text-[13px] text-[#777777]">{formatDisplayDate(booking.date)}</p>

        <div className="relative mt-3 w-full" onClick={(e) => e.stopPropagation()}>
          <TourStartingTimePicker
            value={selectedTime}
            choices={times}
            ariaLabel="Select a starting time"
            onChange={(next) => onTimeChange(option.id, next)}
          />
        </div>
      </div>

      {transfer.pickupRequired && transfer.pickupPlaces.length > 0 && (
        <div className="mt-5 border-t border-[#eeeeee] pt-5" onClick={(e) => e.stopPropagation()}>
          <PickupPlaceSelect
            label="Pickup location"
            required={transfer.pickupRequired}
            places={transfer.pickupPlaces}
            value={pickupPlaceId}
            onChange={onPickupChange}
            placeholder="Select your hotel or pickup point"
          />
        </div>
      )}

      <div className="mt-5 border-t border-[#eeeeee] pt-5">
        {discountCents > 0 ? (
          <>
            <p className="text-sm text-[#777777] line-through">${subtotalPrice.toFixed(2)}</p>
            <p className="text-[22px] font-bold text-[#111111]">{formatCouponMoney(finalTotalCents, currency)}</p>
            <p className="mt-0.5 text-[12px] font-semibold text-emerald-600">
              Coupon {appliedCoupon.code} applied
            </p>
          </>
        ) : (
          <p className="text-[22px] font-bold text-[#111111]">${subtotalPrice.toFixed(2)}</p>
        )}
        <p className="mt-0.5 text-[12.5px] text-[#777777]">
          {guestLines.map((row) => `${row.title} × ${row.quantity} ($${row.price.toFixed(2)})`).join(' · ')}
        </p>
        <p className="text-[12px] text-[#999999]">All taxes and fees included</p>
      </div>

      {isSelected ? (
        pickupBlocked ? (
          <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-center text-[13px] font-medium text-amber-800">
            Choose a pickup location to continue.
          </p>
        ) : guestError ? (
          <p className="mt-5 rounded-xl bg-amber-50 px-4 py-3 text-center text-[13px] font-medium text-amber-800">
            {guestError} Adjust guests above to continue.
          </p>
        ) : (
          <Link
            href={checkoutHref}
            className="mt-5 flex h-[52px] w-full items-center justify-center rounded-full button-gradient text-[14px] font-semibold text-white transition hover:opacity-90"
          >
            Continue to checkout
          </Link>
        )
      ) : (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(option.id);
          }}
          className="mt-5 h-[52px] w-full rounded-full border-2 border-primary bg-white text-[14px] font-semibold text-primary transition hover:bg-primary/5"
        >
          Select
        </button>
      )}
    </div>
  );
}

export default function TourDetailsBookingAvailableOptions({
  tour,
  booking,
  selectedOptionId,
  onSelectOption,
  appliedCoupon,
  availability,
}) {
  const fromBokun = Boolean(tour?.from_bokun);
  const dateSlots = useMemo(
    () => (availability?.slots || []).filter((slot) => slot.date === booking.date),
    [availability, booking.date]
  );

  const options = useMemo(() => {
    const base = tour?.options ?? [];
    return base.map((option) => {
      const rateId = option.bokun_rate_id;
      const pricedSlot = dateSlots.find((slot) => slot.prices?.[rateId] || slot.prices?.[String(rateId)]) || dateSlots[0];
      const prices = livePricesFromSlot(pricedSlot, rateId);
      const bokunTimes = fromBokun
        ? startTimeChoicesForOption(dateSlots, option)
        : DEFAULT_TIMES.map((time) => ({ value: time, label: time }));
      const flexiblePickup = fromBokun && needsFlexiblePickupTimes(
        bokunTimes,
        availability?.booking_type || tour?.bokun_booking_type,
      );
      const times = flexiblePickup
        ? flexiblePickupTimeChoices(bokunTimes[0]?.startTimeId)
        : bokunTimes.length
          ? bokunTimes
          : DEFAULT_TIMES.map((time) => ({ value: time, label: time }));

      return {
        ...option,
        times,
        livePrices: prices || null,
        liveAdultPrice: prices?.adult,
        liveChildPrice: prices?.child,
      };
    });
  }, [tour?.options, fromBokun, dateSlots, availability?.booking_type, tour?.bokun_booking_type]);

  const [times, setTimes] = useState({});
  const [pickupByOption, setPickupByOption] = useState({});

  useEffect(() => {
    setTimes((prev) => {
      const next = { ...prev };
      options.forEach((opt) => {
        if (!next[opt.id] && opt.times?.[0]) {
          const ten = opt.times.find((time) => String(time.value) === '10:00');
          next[opt.id] = ten?.value || opt.times[0].value;
        }
      });
      return next;
    });
  }, [options]);

  const handleTimeChange = (id, time) => {
    setTimes((prev) => ({ ...prev, [id]: time }));
  };

  const activeOptionId = selectedOptionId ?? options[0]?.id ?? null;

  if (!booking?.date) {
    return null;
  }

  if (!options.length) {
    return (
      <div className="rounded-2xl border border-amber-100 bg-amber-50 px-5 py-4 text-sm text-amber-800">
        This tour has no bookable options yet. Please check back later or contact support.
      </div>
    );
  }

  return (
    <div className="px-4 md:px-0">
      <h2 className="mb-5 text-[16px] font-bold text-[#111111]">
        Choose from {options.length} available option{options.length === 1 ? '' : 's'}
      </h2>

      <div className="grid gap-5 gap-y-6 lg:grid-cols-2">
        {options.map((option) => (
          <OptionCard
            key={option.id}
            option={option}
            isSelected={String(activeOptionId) === String(option.id)}
            selectedTime={times[option.id] || option.times?.[0]?.value || DEFAULT_TIMES[1]}
            onTimeChange={handleTimeChange}
            onSelect={onSelectOption}
            tour={tour}
            booking={booking}
            appliedCoupon={appliedCoupon}
            availability={availability}
            dateSlots={dateSlots}
            pickupPlaceId={pickupByOption[option.id] || null}
            onPickupChange={(placeId) => setPickupByOption((prev) => ({ ...prev, [option.id]: placeId }))}
          />
        ))}
      </div>

      {tour?.description && (
        <HtmlContent
          html={tour.description}
          className="my-5 text-[13px] text-[#777777]"
        />
      )}
    </div>
  );
}
