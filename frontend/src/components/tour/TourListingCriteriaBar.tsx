"use client";

import { Minus, Plus, Search, Users } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import LocationSearchField from "@/components/LocationSearchField";
import { SearchDatePicker } from "@/components/SearchDatePicker";
import TourCategoryField from "@/components/TourCategoryField";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { useGetTourFacetsQuery } from "@/redux/fetures/tours/publicToursApi";
import { cn } from "@/lib/utils";
import type { TourSearchParams } from "./tour-search";
import {
  defaultTourListingDate,
  parseTourGuestCount,
  parseTourSearchDate,
} from "./tour-search";

type Props = {
  dict: Dictionary;
  lang: Locale;
  urlCriteria: TourSearchParams;
  initialTourLocations?: string[];
  onApply: (criteria: {
    location: string;
    category: string;
    date?: Date;
    guests: number;
  }) => void;
  className?: string;
};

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

export default function TourListingCriteriaBar({
  dict,
  lang,
  urlCriteria,
  initialTourLocations = [],
  onApply,
  className,
}: Props) {
  const b = dict.hero.booking;
  const fields = dict.tourPage.fields;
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

  const tourCategoryOptions = useMemo(() => {
    const fromDb = Array.isArray(tourFacets?.categories)
      ? (tourFacets.categories as string[])
          .filter((c) => typeof c === "string" && c.trim() !== "")
          .map((c) => ({ value: c, label: c }))
      : [];
    const list =
      fromDb.length > 0
        ? fromDb
        : b.tourCategories.map((c) => ({ value: c.value, label: c.label }));
    const allLabel =
      "allCategories" in fields && typeof fields.allCategories === "string"
        ? fields.allCategories
        : "All categories";
    return [{ value: "", label: allLabel }, ...list];
  }, [tourFacets?.categories, b.tourCategories, fields]);

  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("");
  const [tourDate, setTourDate] = useState<Date | undefined>(defaultTourListingDate);
  const [guests, setGuests] = useState(2);

  useEffect(() => {
    setLocation(urlCriteria.location?.trim() ?? "");
    setCategory(urlCriteria.category?.trim() ?? "");
    setTourDate(parseTourSearchDate(urlCriteria.date) ?? defaultTourListingDate());
    setGuests(parseTourGuestCount(urlCriteria.guests) ?? 2);
  }, [
    urlCriteria.location,
    urlCriteria.category,
    urlCriteria.date,
    urlCriteria.guests,
  ]);

  function apply() {
    onApply({
      location,
      category,
      date: tourDate,
      guests,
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
        <div className="flex min-h-[3.75rem] min-w-0 flex-1 items-center lg:min-h-[4.25rem] lg:flex-[1.15]">
          <LocationSearchField
            dict={dict}
            label={b.location}
            placeholder={b.locationPlaceholder}
            value={location}
            onChange={setLocation}
            tourLocationOptions={tourLocations}
            useTourDbLocations
            tourLocationsLoading={tourLocationsLoading}
            className="w-full"
          />
        </div>

        <div className="flex min-h-[3.75rem] min-w-0 flex-1 items-center lg:min-h-[4.25rem] lg:flex-[1.05]">
          <TourCategoryField
            dict={dict}
            options={tourCategoryOptions}
            value={category}
            onChange={setCategory}
            className="w-full lg:flex-none"
          />
        </div>

        <div className="flex min-h-[3.75rem] min-w-0 items-center lg:min-h-[4.25rem] lg:w-[min(240px,22vw)] lg:shrink-0">
          <SearchDatePicker
            label={b.tourDate}
            value={tourDate}
            onChange={setTourDate}
            lang={lang}
            timeLabel={b.pickupTime}
            className="w-full"
          />
        </div>

        <div className="flex min-h-[3.75rem] min-w-0 items-center lg:min-h-[4.25rem] lg:w-[148px] lg:shrink-0">
          <div className="flex w-full items-center gap-2.5 px-2 py-2.5 lg:px-3 lg:py-3">
            <Users className="h-5 w-5 shrink-0 text-zinc-400" aria-hidden />
            <div className="min-w-0 flex-1">
              <span className="block text-[11px] font-medium leading-none text-zinc-400">
                {b.guests}
              </span>
              <div className="mt-1.5 flex items-center gap-2.5">
                <StepBtn
                  aria={`Decrease ${b.guests}`}
                  onClick={() => setGuests((n) => Math.max(1, n - 1))}
                >
                  <Minus className="h-3 w-3" />
                </StepBtn>
                <span className="min-w-5 text-center text-sm font-semibold tabular-nums text-zinc-900">
                  {guests}
                </span>
                <StepBtn
                  aria={`Increase ${b.guests}`}
                  onClick={() => setGuests((n) => Math.min(20, n + 1))}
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
