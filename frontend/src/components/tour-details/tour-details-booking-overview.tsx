'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import TourDetailsTabsAllInfo from '@/components/tour-details/tour-details-tabs-all-info';
import TourDetailsBookingRight from '@/components/tour-details/tour-details-booking-right';
import TourDetailsBookingAvailableOptions from '@/components/tour-details/tour-details-booking-available-options';
import TourDetailsExtraReviews from './tour-details-extra-reviews';
import { useValidateCouponMutation } from '@/redux/fetures/orders/orderApi';
import { useGetTourAvailabilityQuery } from '@/redux/fetures/tours/publicToursApi';
import { getTourPricingCategories, guestsToPassengers, initialGuestQuantities } from '@/utils/pricingCategories';

function toDateValue(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export default function TourDetailsBookingOverview({ tour }) {
  const [isDatePicked, setIsDatePicked] = useState(false);
  const [activeTab, setActiveTab] = useState('Overview');
  const [booking, setBooking] = useState(() => ({
    date: '',
    guests: initialGuestQuantities(getTourPricingCategories(tour)),
  }));
  const [selectedOptionId, setSelectedOptionId] = useState(null);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [validateCoupon] = useValidateCouponMutation();
  const prevGuestsRef = useRef(booking.guests);
  const prevOptionRef = useRef(selectedOptionId);
  const prevDateRef = useRef(booking.date);

  const options = tour?.options ?? [];
  const fromBokun = Boolean(tour?.from_bokun);
  const range = useMemo(() => {
    const start = new Date();
    const end = new Date();
    end.setDate(end.getDate() + 90);
    return { start: toDateValue(start), end: toDateValue(end) };
  }, []);

  const { data: availability, isFetching: availabilityLoading } = useGetTourAvailabilityQuery(
    { tourId: tour?.id, start: range.start, end: range.end },
    { skip: !fromBokun || !tour?.id }
  );

  useEffect(() => {
    if (!options.length) {
      setSelectedOptionId(null);
      return;
    }

    const stillValid = options.some((opt) => String(opt.id) === String(selectedOptionId));
    if (!stillValid) {
      setSelectedOptionId(options[0].id);
    }
  }, [options, selectedOptionId]);

  const handleBookingChange = useCallback((next) => {
    setBooking(next);
  }, []);

  useEffect(() => {
    if (prevDateRef.current && booking.date && prevDateRef.current !== booking.date) {
      setAppliedCoupon(null);
    }
    prevDateRef.current = booking.date;
  }, [booking.date]);

  const revalidateCoupon = useCallback(async (code, optionId, guests) => {
    if (!code || !optionId || !tour?.id) return;

    try {
      const result = await validateCoupon({
        code,
        tour_id: tour.id,
        tour_option_id: optionId,
        ...(booking.date ? { tour_date: booking.date } : {}),
        passengers: guestsToPassengers(guests, getTourPricingCategories(tour)),
      }).unwrap();

      setAppliedCoupon(result);
    } catch {
      setAppliedCoupon(null);
    }
  }, [tour?.id, booking.date, validateCoupon]);

  useEffect(() => {
    if (!appliedCoupon?.code || !selectedOptionId || !booking.date) {
      prevGuestsRef.current = booking.guests;
      prevOptionRef.current = selectedOptionId;
      return;
    }

    const guestsChanged = JSON.stringify(prevGuestsRef.current) !== JSON.stringify(booking.guests);
    const optionChanged = String(prevOptionRef.current) !== String(selectedOptionId);

    prevGuestsRef.current = booking.guests;
    prevOptionRef.current = selectedOptionId;

    if (!guestsChanged && !optionChanged) return;

    revalidateCoupon(appliedCoupon.code, selectedOptionId, booking.guests);
  }, [
    appliedCoupon?.code,
    selectedOptionId,
    booking.guests,
    booking.date,
    revalidateCoupon,
  ]);

  const openReviewsTab = () => {
    setActiveTab('Reviews');
    requestAnimationFrame(() => {
      document.getElementById('tour-details-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  return (
    <div className="container mx-auto mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
      <div className="order-2 space-y-10 md:order-1 md:col-span-2">
        {isDatePicked && booking.date && (
          <div>
            <TourDetailsBookingAvailableOptions
              tour={tour}
              booking={booking}
              selectedOptionId={selectedOptionId}
              onSelectOption={setSelectedOptionId}
              appliedCoupon={appliedCoupon}
              availability={availability}
            />
          </div>
        )}
        <TourDetailsExtraReviews tour={tour} onSeeAllReviews={openReviewsTab} />
        <TourDetailsTabsAllInfo
          tour={tour}
          activeTab={activeTab}
          onTabChange={setActiveTab}
        />
      </div>
      <div className="order-1 md:order-2 md:col-span-1">
        <TourDetailsBookingRight
          tour={tour}
          setIsDatePicked={setIsDatePicked}
          onBookingChange={handleBookingChange}
          selectedOptionId={selectedOptionId}
          appliedCoupon={appliedCoupon}
          onCouponApplied={setAppliedCoupon}
          onCouponRemoved={() => setAppliedCoupon(null)}
          availability={availability}
          availabilityLoading={availabilityLoading}
        />
      </div>
    </div>
  );
}
