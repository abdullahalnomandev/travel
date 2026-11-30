"use client";

import { ArrowRight, Car, MapPinned, Minus, Plus, Search } from "lucide-react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { useCallback, useMemo, useState, useEffect, type ReactNode } from "react";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import {
  readHomeBookingQuery,
  replaceHomeBookingQuery,
  type HomeBookingTab,
  type HomeTransferMode,
} from "@/lib/home-booking-query";
import { localeHref } from "@/lib/locale-href";
import DurationField from "@/components/DurationField";
import { SearchDatePicker } from "@/components/SearchDatePicker";
import LocationSearchField from "@/components/LocationSearchField";
import TourCategoryField from "@/components/TourCategoryField";
import WeatherCard from "@/components/WeatherCard";
import { useGetTourFacetsQuery } from "@/redux/fetures/tours/publicToursApi";
import {
  defaultTransportDurationBucket,
  transferDurationBucketOptions,
} from "@/lib/transfers/transfer-duration-buckets";
import { transferApiDateFromDate } from "@/lib/transfers/transfer-api-date";
import { sanitizeTransferPickupDate } from "@/lib/transfers/transfer-pickup-calendar";
import { useTransferLocationOptions } from "@/lib/transfers/use-transfer-location-options";
import { cn } from "@/lib/utils";

type Tab = HomeBookingTab;
type TransferMode = HomeTransferMode;

function isoDate(d: Date | undefined) {
  return d ? d.toISOString() : "";
}

export default function HeroBookingBar({
  dict,
  lang,
  weatherCity,
  slideIndicators,
  initialTourLocations = [],
  initialTransferLocations = [],
}: {
  dict: Dictionary;
  lang: Locale;
  weatherCity?: string;
  slideIndicators?: ReactNode;
  initialTourLocations?: string[];
  initialTransferLocations?: string[];
}) {
  const b = dict.hero.booking;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { tab, mode: transferMode } = readHomeBookingQuery(searchParams);
  const isHourly = transferMode === "hourly";
  const { data: tourFacets, isLoading: tourFacetsLoading } = useGetTourFacetsQuery();
  const tourLocations = useMemo(() => {
    const fromApi = Array.isArray(tourFacets?.locations) ? tourFacets.locations : null;
    const source = fromApi?.length ? fromApi : initialTourLocations;
    return (Array.isArray(source) ? source : []).filter(
      (loc): loc is string => typeof loc === "string" && loc.trim() !== "",
    );
  }, [tourFacets?.locations, initialTourLocations]);
  const tourLocationsLoading =
    tourFacetsLoading && tourLocations.length === 0 && initialTourLocations.length === 0;
  const transferDurationOptions = useMemo(
    () => transferDurationBucketOptions(dict),
    [dict],
  );
  const tourCategoryOptions = useMemo(() => {
    const fromDb = Array.isArray(tourFacets?.categories)
      ? (tourFacets.categories as string[])
        .filter((c) => typeof c === "string" && c.trim() !== "")
        .map((c) => ({ value: c, label: c }))
      : [];
    if (fromDb.length > 0) return fromDb;
    return b.tourCategories.map((c) => ({ value: c.value, label: c.label }));
  }, [tourFacets?.categories, b.tourCategories]);
  const defaultCategory = tourCategoryOptions[0]?.value ?? "";
  const defaultDuration = defaultTransportDurationBucket();
  const [from, setFrom] = useState("");
  const [fromCommitted, setFromCommitted] = useState<string | undefined>();
  const [to, setTo] = useState("");
  const [toCommitted, setToCommitted] = useState<string | undefined>();
  const [duration, setDuration] = useState(defaultDuration);
  const [tourLocation, setTourLocation] = useState("");
  const [tourCategory, setTourCategory] = useState("");
  const [pickup, setPickup] = useState<Date | undefined>();
  const [tourDate, setTourDate] = useState<Date | undefined>();
  const [returnDate, setReturnDate] = useState<Date | undefined>();
  const [passengers, setPassengers] = useState(1);
  const [guests, setGuests] = useState(2);

  const outboundFacetFilters = useMemo(
    () => ({
      committedFrom: fromCommitted,
      committedTo: toCommitted,
      direction: "outbound" as const,
      requireCompleteRoute: false,
      allowDateBeforeRoute: true,
      date: pickup ? transferApiDateFromDate(pickup) : undefined,
    }),
    [fromCommitted, toCommitted, pickup],
  );
  const returnFacetFilters = useMemo(
    () => ({
      committedFrom: fromCommitted,
      committedTo: toCommitted,
      direction: "return" as const,
      minDate: pickup ? transferApiDateFromDate(pickup) : undefined,
      requireCompleteRoute: !isHourly,
    }),
    [fromCommitted, toCommitted, pickup, isHourly],
  );
  const {
    fromLocations,
    toLocations,
    transferLocationsLoading,
    bookableDates: outboundBookableDates,
    bookingFacetsLoading: outboundDatesLoading,
    isTransferPickupDayDisabled: isPickupDayDisabledFromApi,
  } = useTransferLocationOptions(initialTransferLocations, outboundFacetFilters);
  const { isTransferPickupDayDisabled: isReturnDayDisabledFromApi, routeDatesMessage: returnRouteMessage } =
    useTransferLocationOptions(initialTransferLocations, returnFacetFilters);

  const transferRouteReady = isHourly
    ? Boolean(fromCommitted)
    : Boolean(fromCommitted && toCommitted);

  const isReturnDayDisabled = useCallback(
    (day: Date) => {
      if (!transferRouteReady || !pickup) return true;
      return isReturnDayDisabledFromApi(day);
    },
    [transferRouteReady, pickup, isReturnDayDisabledFromApi],
  );

  function selectTab(next: Tab) {
    if (next === "tour") {
      setReturnDate(undefined);
      replaceHomeBookingQuery(pathname, router, { tab: "tour" });
      return;
    }
    replaceHomeBookingQuery(pathname, router, {
      tab: "transfer",
      mode: transferMode === "hourly" ? "hourly" : "route",
    });
  }

  function selectTransferMode(next: TransferMode) {
    if (next === "hourly") {
      setReturnDate(undefined);
      replaceHomeBookingQuery(pathname, router, { tab: "transfer", mode: "hourly" });
      return;
    }
    replaceHomeBookingQuery(pathname, router, { tab: "transfer", mode: "route" });
  }

  const transferHref = useMemo(() => {
    const q = new URLSearchParams();
    if (from.trim()) q.set("from", from.trim());
    if (isHourly) {
      q.set("mode", "hourly");
      q.set("duration", duration);
    } else if (to.trim()) {
      q.set("to", to.trim());
    }
    const pickupForUrl = sanitizeTransferPickupDate(pickup, outboundBookableDates);
    if (pickupForUrl) q.set("pickup", isoDate(pickupForUrl));
    if (!isHourly && returnDate) q.set("return", isoDate(returnDate));
    q.set("passengers", String(passengers));
    const base = localeHref(lang, "/transport");
    const query = q.toString();
    return query ? `${base}?${query}` : base;
  }, [from, to, duration, isHourly, pickup, returnDate, passengers, lang, outboundBookableDates]);

  const tourHref = useMemo(() => {
    const q = new URLSearchParams();
    if (tourLocation.trim()) q.set("location", tourLocation.trim());
    if (tourCategory.trim()) q.set("category", tourCategory.trim());
    if (tourDate) q.set("date", isoDate(tourDate));
    q.set("guests", String(guests));
    const base = localeHref(lang, "/tour");
    const query = q.toString();
    return query ? `${base}?${query}` : base;
  }, [tourLocation, tourCategory, tourDate, guests, lang]);

  const isTour = tab === "tour";
  const guestLabel = isTour ? b.guests : b.passengers;
  const guestCount = isTour ? guests : passengers;
  const setGuestCount = isTour ? setGuests : setPassengers;

  useEffect(() => {
    if (!isHourly || transferDurationOptions.length === 0) return;
    const valid = transferDurationOptions.some((o) => o.value === duration);
    if (!valid) {
      setDuration(transferDurationOptions[0]?.value ?? defaultDuration);
    }
  }, [isHourly, transferDurationOptions, duration, defaultDuration]);

  useEffect(() => {
    if (!defaultCategory) return;
    setTourCategory((current) => {
      if (current && tourCategoryOptions.some((o) => o.value === current)) {
        return current;
      }
      return defaultCategory;
    });
  }, [defaultCategory, tourCategoryOptions]);

  useEffect(() => {
    if (!toCommitted && to.trim()) return;
    if (fromCommitted && to.trim() && !toLocations.includes(to.trim())) {
      setTo("");
      setToCommitted(undefined);
    }
  }, [fromCommitted, to, toCommitted, toLocations]);

  useEffect(() => {
    if (!fromCommitted) return;
    if (fromLocations.length > 0 && !fromLocations.includes(fromCommitted)) {
      setFrom("");
      setFromCommitted(undefined);
    }
  }, [fromCommitted, fromLocations]);

  useEffect(() => {
    if (!returnDate || !pickup) return;
    if (returnDate < pickup) setReturnDate(undefined);
  }, [pickup, returnDate]);

  useEffect(() => {
    if (!pickup || outboundBookableDates.length === 0) return;
    const key = transferApiDateFromDate(pickup);
    if (!outboundBookableDates.includes(key)) {
      setPickup(undefined);
    }
  }, [outboundBookableDates, pickup]);

  useEffect(() => {
    if (typeof window === "undefined" || window.location.hash !== "#book") return;
    const el = document.getElementById("book");
    if (!el) return;
    requestAnimationFrame(() => {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }, [tab]);

  return (
    <div id="book" className="reveal relative z-30 w-full max-w-6xl animate-fade-in-up">
      <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="inline-flex rounded-xl bg-white p-1 shadow-md">
          <TabButton
            active={tab === "transfer"}
            onClick={() => selectTab("transfer")}
            icon={<Car className="h-4 w-4" />}
            label={b.tabTransfer}
          />
          <TabButton
            active={tab === "tour"}
            onClick={() => selectTab("tour")}
            icon={<MapPinned className="h-4 w-4" />}
            label={b.tabTour}
          />
        </div>

        {tab === "transfer" ? (
          <div
            className="inline-flex rounded-lg bg-white p-0.5 shadow-md ring-1 ring-zinc-200/80"
            role="group"
            aria-label={b.tabTransfer}
          >
            <ModeChip
              active={transferMode === "route"}
              onClick={() => selectTransferMode("route")}
              label={b.oneWay}
            />
            <ModeChip
              active={transferMode === "hourly"}
              onClick={() => selectTransferMode("hourly")}
              label={b.hourly}
            />
          </div>
        ) : null}
      </div>

      <div className="overflow-visible rounded-xl bg-white p-2 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.5)] lg:p-1.5">
        <div className="flex flex-col gap-1 overflow-visible lg:flex-row lg:items-center lg:gap-0">
          {isTour ? (
            <>
              <LocationSearchField
                dict={dict}
                label={b.location}
                placeholder={b.locationPlaceholder}
                value={tourLocation}
                onChange={setTourLocation}
                tourLocationOptions={tourLocations}
                useTourDbLocations
                tourLocationsLoading={tourLocationsLoading}
                className="lg:flex-1"
              />
              <Divider />
              <TourCategoryField
                dict={dict}
                options={tourCategoryOptions}
                value={tourCategory}
                onChange={setTourCategory}
                className="lg:flex-1"
              />
              <Divider />
              <SearchDatePicker
                label={b.tourDate}
                value={tourDate}
                onChange={setTourDate}
                lang={lang}
                timeLabel={b.pickupTime}
                numberOfMonths={1}
                valuePlaceholder={b.selectDate}
                className="lg:w-[232px] lg:shrink-0"
              />
            </>
          ) : (
            <>
              <LocationSearchField
                dict={dict}
                label={b.from}
                placeholder={b.fromPlaceholder}
                value={from}
                onChange={(next) => {
                  setFrom(next);
                  if (!next.trim()) setFromCommitted(undefined);
                }}
                onPlaceSelect={(place) => {
                  setFromCommitted(
                    place.canonicalLabel?.trim()
                    || (place.subtitle
                      ? `${place.name} — ${place.subtitle}`
                      : place.name),
                  );
                }}
                tourLocationOptions={fromLocations}
                useTourDbLocations
                tourLocationsLoading={transferLocationsLoading}
                className="lg:flex-1"
              />
              <Divider />
              {isHourly ? (
                <DurationField
                  dict={dict}
                  value={duration}
                  onChange={setDuration}
                  options={transferDurationOptions}
                  className="lg:flex-1"
                />
              ) : (
                <LocationSearchField
                  dict={dict}
                  label={b.to}
                  placeholder={b.toPlaceholder}
                  value={to}
                  onChange={(next) => {
                    setTo(next);
                    if (!next.trim()) setToCommitted(undefined);
                  }}
                  onPlaceSelect={(place) => {
                    setToCommitted(
                      place.canonicalLabel?.trim()
                      || (place.subtitle
                        ? `${place.name} — ${place.subtitle}`
                        : place.name),
                    );
                  }}
                  tourLocationOptions={toLocations}
                  useTourDbLocations
                  tourLocationsLoading={transferLocationsLoading && Boolean(fromCommitted)}
                  className="lg:flex-1"
                />
              )}
              <Divider />
              <SearchDatePicker
                label={b.pickupDate}
                value={pickup}
                onChange={setPickup}
                lang={lang}
                timeLabel={b.pickupTime}
                numberOfMonths={1}
                valuePlaceholder={b.selectDate}
                isDayDisabled={isPickupDayDisabledFromApi}
                datesLoading={!isTour && outboundDatesLoading}
                datesLoadingLabel={b.loadingAvailableDates}
                className="lg:w-[232px] lg:shrink-0"
              />
              {!isHourly ? (
                <>
                  <Divider />
                  <div className="lg:w-[232px] lg:shrink-0">
                    {returnDate ? (
                      <SearchDatePicker
                        label={b.returnDate}
                        value={returnDate}
                        onChange={setReturnDate}
                        lang={lang}
                        timeLabel={b.pickupTime}
                        numberOfMonths={1}
                        valuePlaceholder={b.selectDate}
                        isDayDisabled={isReturnDayDisabled}
                        onClear={() => setReturnDate(undefined)}
                        clearAriaLabel={b.clearReturn}
                        className="w-full"
                      />
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          if (!pickup) return;
                          const d = new Date(pickup);
                          d.setDate(d.getDate() + 3);
                          setReturnDate(d);
                        }}
                        disabled={!pickup}
                        className="flex h-14 w-full items-center gap-2 rounded-lg px-4 text-sm font-medium text-zinc-500 transition hover:bg-zinc-50 hover:text-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <Plus className="h-4 w-4 text-[var(--gold-600)]" />
                        {b.addReturn}
                      </button>
                    )}
                  </div>
                </>
              ) : null}
            </>
          )}

          <Divider />

          <div className="flex flex-col justify-center px-2 py-2.5 lg:w-[132px] lg:shrink-0 lg:px-3 lg:py-3">
            <p className="text-[11px] font-medium leading-none text-zinc-400">{guestLabel}</p>
            <div className="mt-1.5 flex items-center gap-2.5">
              <StepBtn
                aria={`Decrease ${guestLabel}`}
                onClick={() => setGuestCount((n) => Math.max(1, n - 1))}
              >
                <Minus className="h-3 w-3" />
              </StepBtn>
              <span className="min-w-[1rem] text-center text-sm font-semibold text-zinc-900">
                {guestCount}
              </span>
              <StepBtn
                aria={`Increase ${guestLabel}`}
                onClick={() => setGuestCount((n) => Math.min(20, n + 1))}
              >
                <Plus className="h-3 w-3" />
              </StepBtn>
            </div>
          </div>

          <button
            type="button"
            onClick={() => router.push(isTour ? tourHref : transferHref)}
            className="booking-cta btn-interactive group cursor-pointer mt-1 flex h-14 shrink-0 items-center justify-center rounded-lg px-7 text-sm font-semibold text-white lg:mt-0 lg:ml-1 lg:h-16 lg:px-9"
          >
            <span
              key={isTour ? "search" : "prices"}
              className="relative z-10 flex items-center gap-2.5 animate-booking-cta-label"
            >
              {isTour ? (
                <>
                  <span>{b.search}</span>
                  <Search className="h-4 w-4 shrink-0 transition-transform duration-300 ease-out group-hover:scale-110 group-hover:-rotate-6 group-active:scale-95" />
                </>
              ) : (
                <>
                  <span>{b.seePrices}</span>
                  <ArrowRight className="h-4 w-4 shrink-0 transition-transform duration-300 ease-out group-hover:translate-x-1.5 group-active:translate-x-0.5" />
                </>
              )}
            </span>
          </button>
        </div>
      </div>

      {weatherCity || slideIndicators ? (
        <div className="mt-4 flex flex-col-reverse items-stretch gap-4 sm:mt-5 sm:flex-row sm:items-end sm:justify-between">
          {slideIndicators ? (
            <div className="flex justify-center sm:justify-start">{slideIndicators}</div>
          ) : (
            <span className="hidden sm:block sm:flex-1" aria-hidden />
          )}
          {weatherCity ? (
            <div className="flex justify-center sm:justify-end">
              <WeatherCard key={weatherCity} dict={dict} city={weatherCity} />
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function StepBtn({
  children,
  onClick,
  aria,
}: {
  children: ReactNode;
  onClick: () => void;
  aria: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={aria}
      className="flex h-6 w-6 items-center justify-center rounded-full border border-[var(--gold-300)] text-[var(--gold-700)] transition hover:border-[var(--gold-600)] hover:bg-[var(--gold-100)]"
    >
      {children}
    </button>
  );
}

function ModeChip({
  active,
  onClick,
  label,
}: {
  active: boolean;
  onClick: () => void;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-md px-3 py-1.5 cursor-pointer text-xs font-semibold transition-colors",
        active
          ? "bg-zinc-900 text-white shadow-sm"
          : "text-zinc-900 hover:bg-black/10",
      )}
    >
      {label}
    </button>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
  label: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex min-h-10 items-center cursor-pointer gap-2 rounded-lg px-4 py-2 text-sm font-semibold transition-colors duration-200",
        "active:translate-y-0 active:scale-100",
        active ? "bg-zinc-950 text-white" : "text-zinc-600 hover:bg-zinc-50",
      )}
    >
      <span className={active ? "text-[var(--gold-300)]" : "text-[var(--gold-600)]"}>{icon}</span>
      {label}
    </button>
  );
}

function Divider() {
  return <div className="hidden h-10 w-px shrink-0 bg-zinc-200 lg:block" aria-hidden />;
}
