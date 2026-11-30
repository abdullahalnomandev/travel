"use client";

import { Minus, Plus, Search, Users } from "lucide-react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import LocationSearchField from "@/components/LocationSearchField";
import { SearchDatePicker } from "@/components/SearchDatePicker";
import TourCategoryField from "@/components/TourCategoryField";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import { useGetTourFacetsQuery } from "@/redux/fetures/tours/publicToursApi";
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
};

/** Same shell as Location / Category / Date fields on the tour listing sidebar. */
const FIELD_SHELL =
  "w-full rounded-xl border border-zinc-100 bg-zinc-50/50";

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

export default function TourListingCriteriaSidebar({
  dict,
  lang,
  urlCriteria,
  initialTourLocations = [],
  onApply,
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
    <div className="flex flex-col gap-4">
      <LocationSearchField
        dict={dict}
        label={fields.location}
        placeholder={b.locationPlaceholder}
        value={location}
        onChange={setLocation}
        tourLocationOptions={tourLocations}
        useTourDbLocations
        tourLocationsLoading={tourLocationsLoading}
        className={FIELD_SHELL}
      />
      <TourCategoryField
        dict={dict}
        options={tourCategoryOptions}
        value={category}
        onChange={setCategory}
        className={cn(FIELD_SHELL, "lg:flex-none")}
      />
      <SearchDatePicker
        label={fields.date}
        value={tourDate}
        onChange={setTourDate}
        lang={lang}
        timeLabel={b.pickupTime}
        className={FIELD_SHELL}
      />
      <div
        className={cn(
          "flex min-w-0 items-center gap-2.5 px-2 py-2.5 lg:px-3 lg:py-3",
          FIELD_SHELL,
        )}
      >
        <Users className="h-5 w-5 shrink-0 text-zinc-400" aria-hidden />
        <div className="min-w-0 flex-1">
          <span className="block text-[11px] font-medium leading-none text-zinc-400">
            {fields.guests}
          </span>
          <div className="mt-1.5 flex h-5 items-center gap-2">
            <StepBtn
              aria={`Decrease ${fields.guests}`}
              onClick={() => setGuests((n) => Math.max(1, n - 1))}
            >
              <Minus className="h-2.5 w-2.5" />
            </StepBtn>
            <span className="min-w-5 text-center text-sm font-semibold leading-none tabular-nums text-zinc-900">
              {guests}
            </span>
            <StepBtn
              aria={`Increase ${fields.guests}`}
              onClick={() => setGuests((n) => Math.min(20, n + 1))}
            >
              <Plus className="h-2.5 w-2.5" />
            </StepBtn>
          </div>
        </div>
      </div>
      <button
        type="button"
        onClick={apply}
        className="booking-cta btn-interactive flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl text-sm font-semibold text-white"
      >
        <span>{b.search}</span>
        <Search className="h-4 w-4 shrink-0" aria-hidden />
      </button>
    </div>
  );
}
