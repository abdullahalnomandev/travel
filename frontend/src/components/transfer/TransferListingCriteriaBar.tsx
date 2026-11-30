"use client";

import { Minus, Plus, Search } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import LocationSearchField from "@/components/LocationSearchField";
import { SearchDatePicker } from "@/components/SearchDatePicker";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import {
  defaultTransportDurationBucket,
  parseTransferDurationBucket,
} from "@/lib/transfers/transfer-duration-buckets";
import { transferApiDateFromDate } from "@/lib/transfers/transfer-api-date";
import { sanitizeTransferPickupDate } from "@/lib/transfers/transfer-pickup-calendar";
import { useTransferLocationOptions } from "@/lib/transfers/use-transfer-location-options";
import { cn } from "@/lib/utils";
import {
  transferEditFormFromParams,
  type TransferEditFormValues,
  type TransferSearchParams,
} from "./transfer-search";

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
      className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-300 text-zinc-700 transition hover:border-zinc-900"
    >
      {children}
    </button>
  );
}

export default function TransferListingCriteriaBar({
  dict,
  lang,
  urlCriteria,
  initialTransferLocations = [],
  onApply,
  className,
}: {
  dict: Dictionary;
  lang: Locale;
  urlCriteria: TransferSearchParams;
  initialTransferLocations?: string[];
  onApply: (values: TransferEditFormValues) => void;
  className?: string;
}) {
  const b = dict.hero.booking;
  const isHourly = urlCriteria.mode === "hourly";

  const [from, setFrom] = useState("");
  const [fromCommitted, setFromCommitted] = useState<string | undefined>();
  const [to, setTo] = useState("");
  const [toCommitted, setToCommitted] = useState<string | undefined>();
  const [pickup, setPickup] = useState<Date | undefined>();
  const [passengers, setPassengers] = useState(1);

  const facetFilters = useMemo(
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
  const {
    fromLocations,
    toLocations,
    transferLocationsLoading,
    bookableDates,
    isTransferPickupDayDisabled,
  } = useTransferLocationOptions(initialTransferLocations, facetFilters);

  useEffect(() => {
    const initial = transferEditFormFromParams(urlCriteria, dict);
    setFrom(initial.from);
    setFromCommitted(initial.from.trim() ? initial.from.trim() : undefined);
    setTo(initial.to);
    setToCommitted(initial.to.trim() ? initial.to.trim() : undefined);
    setPickup(initial.pickup);
    setPassengers(initial.passengers);
  }, [urlCriteria, dict]);

  useEffect(() => {
    if (!pickup || bookableDates.length === 0) return;
    const key = transferApiDateFromDate(pickup);
    if (!bookableDates.includes(key)) {
      setPickup(undefined);
    }
  }, [bookableDates, pickup]);

  useEffect(() => {
    if (!fromCommitted) return;
    if (fromLocations.length > 0 && !fromLocations.includes(fromCommitted)) {
      setFrom("");
      setFromCommitted(undefined);
    }
  }, [fromCommitted, fromLocations]);

  function apply() {
    const durationValue = isHourly
      ? (parseTransferDurationBucket(urlCriteria.duration)
        ?? defaultTransportDurationBucket())
      : "";
    onApply({
      from,
      to,
      pickup: sanitizeTransferPickupDate(pickup, bookableDates),
      returnDate: undefined,
      passengers,
      isHourly,
      duration: durationValue,
      hasReturnInUrl: false,
    });
  }

  return (
    <div
      className={cn(
        "w-full overflow-hidden rounded-2xl border border-zinc-200/90 bg-white shadow-[0_4px_24px_-6px_rgba(0,0,0,0.08)]",
        className,
      )}
    >
      <div
        className={cn(
          "flex flex-col lg:flex-row lg:items-stretch",
          "divide-y divide-zinc-200 lg:divide-x lg:divide-y-0",
        )}
      >
        <div className="flex min-h-[3.75rem] min-w-0 flex-1 items-center lg:min-h-[4.25rem]">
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
            className="w-full"
          />
        </div>
        {!isHourly ? (
          <div className="flex min-h-[3.75rem] min-w-0 flex-1 items-center lg:min-h-[4.25rem]">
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
              tourLocationsLoading={transferLocationsLoading}
              className="w-full"
            />
          </div>
        ) : null}
        <div className="flex min-h-[3.75rem] min-w-0 items-center lg:min-h-[4.25rem] lg:w-[min(240px,22vw)] lg:shrink-0">
          <SearchDatePicker
            label={b.pickupDate}
            value={pickup}
            onChange={setPickup}
            lang={lang}
            timeLabel={b.pickupTime}
            valuePlaceholder={b.selectDate}
            isDayDisabled={isTransferPickupDayDisabled}
            className="w-full"
          />
        </div>
        <div className="flex min-h-[3.75rem] min-w-0 items-center lg:min-h-[4.25rem] lg:w-[148px] lg:shrink-0">
          <div className="flex w-full items-center gap-2.5 px-2 py-2.5 lg:px-3 lg:py-3">
            <div className="min-w-0 flex-1">
              <span className="block text-[11px] font-medium leading-none text-zinc-400">
                {b.passengers}
              </span>
              <div className="mt-1.5 flex items-center gap-2.5">
                <StepBtn
                  aria={`Decrease ${b.passengers}`}
                  onClick={() => setPassengers((n) => Math.max(1, n - 1))}
                >
                  <Minus className="h-3 w-3" />
                </StepBtn>
                <span className="min-w-5 text-center text-sm font-semibold tabular-nums text-zinc-900">
                  {passengers}
                </span>
                <StepBtn
                  aria={`Increase ${b.passengers}`}
                  onClick={() => setPassengers((n) => Math.min(20, n + 1))}
                >
                  <Plus className="h-3 w-3" />
                </StepBtn>
              </div>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={apply}
          className="booking-cta btn-interactive group flex h-14 w-full shrink-0 cursor-pointer items-center justify-center gap-2.5 px-8 text-sm font-semibold text-white lg:min-h-[4.25rem] lg:w-auto lg:min-w-[10rem] lg:px-10"
        >
          <span>{b.search}</span>
          <Search className="h-4 w-4 shrink-0" aria-hidden />
        </button>
      </div>
    </div>
  );
}
