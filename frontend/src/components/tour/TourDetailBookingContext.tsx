"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import {
  stripTourCalendarDay,
  toTourDateValue,
  tourAvailabilityQueryRange,
} from "@/lib/tours/tour-availability-dates";
import {
  applyBookingDateQueryParams,
  stripBookingDateQueryParams,
} from "@/lib/tours/tour-detail-booking-url";
import { useGetTourAvailabilityQuery } from "@/redux/fetures/tours/publicToursApi";
import {
  categoryKey,
  clampGuestsToLimits,
  getTourPricingCategories,
  guestLimits,
  guestsToPassengers,
  initialGuestQuantities,
  livePricesFromSlot,
  totalGuestQuantity,
} from "@/utils/pricingCategories";
import { parseTourSearchDate } from "./tour-search";
import type { TourDetailCopy } from "./tour-detail-copy";
import type { TourListing } from "./tour-listings";

export type AppliedCoupon = {
  code: string;
  discount_amount?: number;
  discount_percent?: number;
  subtotal_amount?: number;
  total_amount?: number;
  type?: string;
  value?: number;
};

type TourOption = {
  id?: string | number;
  bokun_rate_id?: string | number;
  min_per_booking?: number;
  max_per_booking?: number;
};

type TourDetailBookingContextValue = {
  dict: Dictionary;
  lang: Locale;
  d: TourDetailCopy;
  tour: TourListing;
  apiTour: Record<string, unknown>;
  currencyLabel: string;
  fromBokun: boolean;
  tourOptions: TourOption[];
  categories: ReturnType<typeof getTourPricingCategories>;
  availability: Record<string, unknown> | undefined;
  availabilityLoading: boolean;
  guestQty: Record<string, number>;
  setGuestQty: React.Dispatch<React.SetStateAction<Record<string, number>>>;
  tourDate: Date | undefined;
  setTourDate: (date: Date | undefined) => void;
  selectedDateStr: string;
  dateSlots: Array<Record<string, unknown>>;
  limits: ReturnType<typeof guestLimits>;
  livePrices: ReturnType<typeof import("@/utils/pricingCategories").livePricesFromSlot>;
  bookingHint: string | null;
  setBookingHint: (hint: string | null) => void;
  appliedCoupon: AppliedCoupon | null;
  setAppliedCoupon: (coupon: AppliedCoupon | null) => void;
  selectedOptionId: string | number | null;
  setSelectedOptionId: (id: string | number | null) => void;
  passengersForCoupon: ReturnType<typeof guestsToPassengers>;
  totalSelected: number;
  hasAvailabilityRules: boolean;
  isCalendarDayDisabled: (day: Date) => boolean;
  fromTransportSearch: boolean;
  transportFrom: string | undefined;
  transportTo: string | undefined;
  transportPickup: string | undefined;
};

const TourDetailBookingContext = createContext<TourDetailBookingContextValue | null>(
  null,
);

/** Calendar day from `pickup` / `date` query — ignore clock time. */
function parseQueryBookingDate(iso?: string): Date | undefined {
  if (!iso?.trim()) return undefined;
  const trimmed = iso.trim();
  if (trimmed.includes("T")) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(
        parsed.getFullYear(),
        parsed.getMonth(),
        parsed.getDate(),
        parsed.getHours(),
        parsed.getMinutes(),
        0,
        0,
      );
    }
  }
  const match = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);
    if (!year || !month || !day) return undefined;
    return new Date(year, month - 1, day, 0, 0, 0, 0);
  }
  return parseTourSearchDate(iso);
}

export function useTourDetailBooking() {
  const ctx = useContext(TourDetailBookingContext);
  if (!ctx) {
    throw new Error("useTourDetailBooking must be used within TourDetailBookingProvider");
  }
  return ctx;
}

export function TourDetailBookingProvider({
  dict,
  lang,
  d,
  tour,
  apiTour,
  currencyLabel,
  children,
}: {
  dict: Dictionary;
  lang: Locale;
  d: TourDetailCopy;
  tour: TourListing;
  apiTour: Record<string, unknown>;
  currencyLabel: string;
  children: ReactNode;
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const guestsHydratedRef = useRef(false);

  const replaceSearchParams = useCallback(
    (next: URLSearchParams) => {
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router],
  );

  const fromTransportSearch =
    searchParams.get("from_transport") === "1" ||
    searchParams.get("from_transfer") === "1";
  const transportFrom = searchParams.get("from")?.trim() || undefined;
  const transportTo = searchParams.get("to")?.trim() || undefined;
  const transportPickup =
    searchParams.get("pickup")?.trim() ||
    searchParams.get("date")?.trim() ||
    undefined;

  const fromBokun = Boolean(apiTour.from_bokun);
  const tourOptions = (apiTour.options as TourOption[] | undefined) ?? [];

  const categories = useMemo(
    () => getTourPricingCategories(apiTour),
    [apiTour],
  );

  const bookingDateFromUrl = useMemo(() => {
    const iso =
      searchParams.get("pickup") ?? searchParams.get("date") ?? undefined;
    const parsed = parseQueryBookingDate(iso);
    return parsed ? toTourDateValue(stripTourCalendarDay(parsed)) : undefined;
  }, [searchParams]);

  const availabilityRange = useMemo(
    () => tourAvailabilityQueryRange(90, bookingDateFromUrl),
    [bookingDateFromUrl],
  );
  const {
    data: availability,
    isFetching: availabilityLoading,
    isUninitialized: availabilityUninitialized,
  } = useGetTourAvailabilityQuery(
    { tourId: tour.id, ...availabilityRange },
    {
      skip: !fromBokun || !tour.id,
      refetchOnMountOrArgChange: true,
    },
  );

  const availableDateSet = useMemo(() => {
    const dates = fromBokun
      ? (availability?.dates as string[] | undefined) ?? []
      : (apiTour.available_dates as string[] | undefined) ?? [];
    return new Set(dates.map((value) => String(value).slice(0, 10)));
  }, [fromBokun, availability?.dates, apiTour.available_dates]);

  const hasAvailabilityRules = fromBokun || availableDateSet.size > 0;

  const [guestQty, setGuestQty] = useState<Record<string, number>>(() =>
    initialGuestQuantities(categories),
  );
  const [tourDate, setTourDateState] = useState<Date | undefined>(undefined);
  const [bookingHint, setBookingHint] = useState<string | null>(null);

  const isDateBookable = useCallback(
    (dayValue: string) => {
      if (!hasAvailabilityRules) return true;
      if (fromBokun && availableDateSet.size === 0) return false;
      return availableDateSet.has(dayValue);
    },
    [hasAvailabilityRules, fromBokun, availableDateSet],
  );

  const setTourDate = useCallback(
    (date: Date | undefined) => {
      if (date) {
        const dayValue = toTourDateValue(stripTourCalendarDay(date));
        if (!isDateBookable(dayValue)) return;
      }
      setTourDateState(date);
      const params = new URLSearchParams(searchParams.toString());
      if (!date) {
        replaceSearchParams(stripBookingDateQueryParams(params));
        return;
      }
      replaceSearchParams(applyBookingDateQueryParams(params, date));
      setBookingHint(null);
    },
    [isDateBookable, searchParams, replaceSearchParams],
  );
  const [appliedCoupon, setAppliedCoupon] = useState<AppliedCoupon | null>(null);
  const [selectedOptionId, setSelectedOptionId] = useState<string | number | null>(
    () => tourOptions[0]?.id ?? null,
  );

  const selectedOption = useMemo(() => {
    if (!tourOptions.length) return null;
    if (selectedOptionId == null) return tourOptions[0] ?? null;
    return (
      tourOptions.find((opt) => String(opt.id) === String(selectedOptionId)) ??
      tourOptions[0] ??
      null
    );
  }, [tourOptions, selectedOptionId]);

  const selectedDateStr = tourDate
    ? toTourDateValue(stripTourCalendarDay(tourDate))
    : "";

  const dateSlots = useMemo(() => {
    if (!selectedDateStr) return [];
    const slots =
      (availability?.slots as Array<Record<string, unknown>> | undefined) ?? [];
    return slots.filter((slot) => slot.date === selectedDateStr);
  }, [availability?.slots, selectedDateStr]);

  const dateSlotsForSelectedRate = useMemo(() => {
    if (!fromBokun || !dateSlots.length) return dateSlots;
    const rateId = selectedOption?.bokun_rate_id;
    if (rateId == null || rateId === "") return dateSlots;
    const key = String(rateId);
    const scoped = dateSlots.filter((slot) => {
      const prices = (slot as { prices?: Record<string, unknown> }).prices;
      return prices?.[key] != null;
    });
    return scoped.length ? scoped : dateSlots;
  }, [fromBokun, dateSlots, selectedOption?.bokun_rate_id]);

  const limits = useMemo(
    () =>
      guestLimits({
        option: selectedOption,
        tour: apiTour,
        dateSlots: fromBokun ? dateSlotsForSelectedRate : [],
      }),
    [selectedOption, apiTour, fromBokun, dateSlotsForSelectedRate],
  );

  const livePrices = useMemo(() => {
    if (!fromBokun || !selectedDateStr || !dateSlots.length) return null;
    const rateId = selectedOption?.bokun_rate_id;
    const slot =
      dateSlots.find(
        (item) =>
          rateId &&
          (item as { prices?: Record<string, unknown> }).prices?.[String(rateId)],
      ) ?? dateSlots[0];
    return livePricesFromSlot(slot, rateId);
  }, [fromBokun, selectedDateStr, dateSlots, selectedOption?.bokun_rate_id]);

  useEffect(() => {
    setGuestQty(initialGuestQuantities(categories));
    guestsHydratedRef.current = false;
  }, [tour.id, categories]);

  const availabilityReady =
    !fromBokun ||
    !tour.id ||
    Boolean(availability) ||
    (!availabilityLoading && !availabilityUninitialized);

  useEffect(() => {
    if (!availabilityReady) return;

    const dateIso =
      searchParams.get("pickup") ?? searchParams.get("date") ?? undefined;
    const parsedDate = parseQueryBookingDate(dateIso);

    if (!parsedDate || !bookingDateFromUrl) {
      return;
    }

    if (isDateBookable(bookingDateFromUrl)) {
      const current = tourDate
        ? toTourDateValue(stripTourCalendarDay(tourDate))
        : "";
      if (current !== bookingDateFromUrl) {
        setTourDateState(parsedDate);
        setBookingHint(null);
      }
      return;
    }

    setTourDateState(undefined);
    setBookingHint(d.selectDateRequired);
    replaceSearchParams(
      stripBookingDateQueryParams(new URLSearchParams(searchParams.toString())),
    );
  }, [
    availabilityReady,
    bookingDateFromUrl,
    searchParams,
    isDateBookable,
    d.selectDateRequired,
    replaceSearchParams,
    tourDate,
  ]);

  useEffect(() => {
    if (!categories.length) return;
    if (guestsHydratedRef.current) return;

    const adult = Number.parseInt(searchParams.get("adult") ?? "", 10);
    const youth = Number.parseInt(searchParams.get("youth") ?? "", 10);
    const child = Number.parseInt(searchParams.get("child") ?? "", 10);
    const infant = Number.parseInt(searchParams.get("infant") ?? "", 10);
    const hasGuestParams = [adult, youth, child, infant].some(
      (n) => Number.isFinite(n) && n >= 0,
    );

    if (hasGuestParams) {
      setGuestQty((prev) => {
        const next = { ...prev };
        for (const category of categories) {
          const key = categoryKey(category);
          const ticket = String(category.ticketCategory ?? "").toUpperCase();
          let qty = 0;
          if (ticket === "ADULT" && Number.isFinite(adult)) qty = adult;
          else if (ticket === "YOUTH" && Number.isFinite(youth)) qty = youth;
          else if (ticket === "CHILD" && Number.isFinite(child)) qty = child;
          else if (ticket === "INFANT" && Number.isFinite(infant)) qty = infant;
          if (qty > 0) next[key] = qty;
        }
        const total = Object.values(next).reduce(
          (sum, v) => sum + Number(v || 0),
          0,
        );
        if (total === 0) {
          const fallback =
            categories.find(
              (c) => String(c.ticketCategory ?? "").toUpperCase() === "ADULT",
            ) ?? categories[0];
          if (fallback) {
            next[categoryKey(fallback)] = Math.max(
              1,
              Number.isFinite(adult) && adult > 0 ? adult : 1,
            );
          }
        }
        return next;
      });
    }

    guestsHydratedRef.current = true;
  }, [searchParams, categories]);

  useEffect(() => {
    if (!tourOptions.length) {
      setSelectedOptionId(null);
      return;
    }
    const valid = tourOptions.some(
      (opt) => String(opt.id) === String(selectedOptionId),
    );
    if (!valid) {
      setSelectedOptionId(tourOptions[0]?.id ?? null);
    }
  }, [tourOptions, selectedOptionId]);

  useEffect(() => {
    if (!tourDate || !availabilityReady) return;
    const value = toTourDateValue(stripTourCalendarDay(tourDate));
    if (!isDateBookable(value)) {
      setTourDateState(undefined);
      setBookingHint(d.selectDateRequired);
    }
  }, [
    tourDate,
    availabilityReady,
    isDateBookable,
    d.selectDateRequired,
  ]);

  useEffect(() => {
    setGuestQty((prev) => {
      const next = clampGuestsToLimits(prev, categories, limits);
      return JSON.stringify(next) === JSON.stringify(prev) ? prev : next;
    });
  }, [selectedOptionId, selectedDateStr, limits.min, limits.max, categories]);

  useEffect(() => {
    if (!selectedDateStr) {
      setAppliedCoupon(null);
    }
  }, [selectedDateStr]);

  const passengersForCoupon = guestsToPassengers(guestQty, categories);
  const totalSelected = totalGuestQuantity(guestQty);

  function isCalendarDayDisabled(day: Date) {
    if (fromBokun && (availabilityLoading || availabilityUninitialized)) {
      return true;
    }
    if (fromBokun && availabilityReady && availableDateSet.size === 0) {
      return true;
    }
    if (!hasAvailabilityRules) return false;
    return !availableDateSet.has(toTourDateValue(stripTourCalendarDay(day)));
  }

  const value: TourDetailBookingContextValue = {
    dict,
    lang,
    d,
    tour,
    apiTour,
    currencyLabel,
    fromBokun,
    tourOptions,
    categories,
    availability: availability as Record<string, unknown> | undefined,
    availabilityLoading,
    guestQty,
    setGuestQty,
    tourDate,
    setTourDate,
    selectedDateStr,
    dateSlots,
    limits,
    livePrices,
    bookingHint,
    setBookingHint,
    appliedCoupon,
    setAppliedCoupon,
    selectedOptionId,
    setSelectedOptionId,
    passengersForCoupon,
    totalSelected,
    hasAvailabilityRules,
    isCalendarDayDisabled,
    fromTransportSearch,
    transportFrom,
    transportTo,
    transportPickup,
  };

  return (
    <TourDetailBookingContext.Provider value={value}>
      {children}
    </TourDetailBookingContext.Provider>
  );
}
