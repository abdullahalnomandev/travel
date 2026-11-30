"use client";

import { cn } from "@/lib/utils";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import TourListingCriteriaSidebar from "./TourListingCriteriaSidebar";
import TourListingStars from "./TourListingStars";
import TourPriceRangeSlider from "./TourPriceRangeSlider";
import { TOUR_FILTER_CARD } from "./tour-layout";
import type { TourSearchParams } from "./tour-search";
import {
  createDefaultTourFilters,
  getTourPriceBounds,
  type TourDurationBucket,
  type TourFilterState,
} from "./tour-listings";

type Props = {
  dict: Dictionary;
  lang: Locale;
  urlCriteria: TourSearchParams;
  initialTourLocations?: string[];
  onApplyListingCriteria: (criteria: {
    location: string;
    category: string;
    date?: Date;
    guests: number;
  }) => void;
  filters: TourFilterState;
  onFiltersChange: (next: TourFilterState) => void;
  onClearFilters: () => void;
  /** Trip fields in sidebar (desktop). Off in mobile drawer when top bar is used. */
  showTripCriteria?: boolean;
  excludeDurationBuckets?: TourDurationBucket[];
  className?: string;
};

function FilterCard({
  title,
  children,
  action,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <section className={TOUR_FILTER_CARD}>
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-heading text-base font-semibold leading-tight text-zinc-900 sm:text-lg">
          {title}
        </h2>
        {action}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

const filterCheckboxClass =
  "size-4 shrink-0 rounded-[3px] border border-zinc-300 bg-white accent-zinc-900 shadow-none focus-visible:ring-2 focus-visible:ring-zinc-400/40";

export type { TourFilterState };

export default function TourSearchSidebar({
  dict,
  lang,
  urlCriteria,
  initialTourLocations = [],
  onApplyListingCriteria,
  filters,
  onFiltersChange,
  onClearFilters,
  showTripCriteria = true,
  excludeDurationBuckets = [],
  className,
}: Props) {
  const f = dict.tourPage.filters;
  const listing = dict.tourPage.listing;
  const { min: priceMinBound, max: priceMaxBound } = getTourPriceBounds(dict);
  const currency = f.filterCurrency;

  const durationOptions: { value: TourDurationBucket; label: string }[] = [
    { value: "0-2", label: f.duration0to2 },
    { value: "2-4", label: f.duration2to4 },
    { value: "4-8", label: f.duration4to8 },
    { value: "fullday", label: f.durationFullday },
    { value: "multi", label: f.durationMulti },
  ].filter((opt) => !excludeDurationBuckets.includes(opt.value));

  const toggleStar = (star: number) => {
    const set = new Set(filters.starFilters);
    if (set.has(star)) set.delete(star);
    else set.add(star);
    onFiltersChange({
      ...filters,
      starFilters: [...set].sort((a, b) => b - a),
    });
  };

  const toggleDuration = (bucket: TourDurationBucket) => {
    const set = new Set(filters.durationBuckets);
    if (set.has(bucket)) set.delete(bucket);
    else set.add(bucket);
    onFiltersChange({ ...filters, durationBuckets: [...set] });
  };

  const clearAction = (
    <button
      type="button"
      onClick={onClearFilters}
      className="shrink-0 text-xs font-semibold text-zinc-500 transition hover:text-zinc-900"
    >
      {listing.clearAll}
    </button>
  );

  return (
    <aside className={cn("flex flex-col gap-4", className)}>
      {showTripCriteria ? (
        <FilterCard title={f.sidebarTitle} action={clearAction}>
          <TourListingCriteriaSidebar
            dict={dict}
            lang={lang}
            urlCriteria={urlCriteria}
            initialTourLocations={initialTourLocations}
            onApply={onApplyListingCriteria}
          />
        </FilterCard>
      ) : null}

      <FilterCard title={f.priceTitle} action={showTripCriteria ? undefined : clearAction}>
        <div className="flex flex-col gap-y-4">
          <TourPriceRangeSlider
            minBound={priceMinBound}
            maxBound={priceMaxBound}
            minValue={filters.priceMin}
            maxValue={filters.priceMax}
            onMinChange={(priceMin) => onFiltersChange({ ...filters, priceMin })}
            onMaxChange={(priceMax) => onFiltersChange({ ...filters, priceMax })}
          />
          <p className="text-sm text-zinc-500">
            {f.priceLabel}{" "}
            <span className="font-semibold text-zinc-900">
              {currency}
              {filters.priceMin} - {currency}
              {filters.priceMax}
            </span>
          </p>
        </div>
      </FilterCard>

      <FilterCard title={f.reviewsTitle}>
        <ul className="flex flex-col gap-y-3">
          {[5, 4, 3, 2, 1].map((star) => (
            <li key={star}>
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={filters.starFilters.includes(star)}
                  onChange={() => toggleStar(star)}
                  className={filterCheckboxClass}
                />
                <TourListingStars rating={star} count={0} hideCount filterStyle />
              </label>
            </li>
          ))}
        </ul>
      </FilterCard>

      <FilterCard title={f.durationTitle}>
        <ul className="flex flex-col gap-y-3">
          {durationOptions.map((opt) => (
            <li key={opt.value}>
              <label className="flex cursor-pointer items-center gap-3 text-sm text-zinc-700">
                <input
                  type="checkbox"
                  checked={filters.durationBuckets.includes(opt.value)}
                  onChange={() => toggleDuration(opt.value)}
                  className={filterCheckboxClass}
                />
                {opt.label}
              </label>
            </li>
          ))}
        </ul>
      </FilterCard>
    </aside>
  );
}

export function resetTourFilters(dict: Dictionary): TourFilterState {
  return createDefaultTourFilters(dict);
}
