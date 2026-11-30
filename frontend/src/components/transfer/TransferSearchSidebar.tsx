"use client";

import type { Dictionary, Locale } from "@/lib/dictionaries";
import { TOUR_FILTER_CARD } from "@/components/tour/tour-layout";
import TourSearchSidebar, { type TourFilterState } from "@/components/tour/TourSearchSidebar";
import TransferListingCriteriaSidebar from "./TransferListingCriteriaSidebar";
import type { TransferEditFormValues, TransferSearchParams } from "./transfer-search";

export default function TransferSearchSidebar({
  dict,
  lang,
  urlCriteria,
  initialTransferLocations = [],
  onApplyTransferCriteria,
  filters,
  onFiltersChange,
  onClearFilters,
  showTripCriteria = true,
  className,
}: {
  dict: Dictionary;
  lang: Locale;
  urlCriteria: TransferSearchParams;
  initialTransferLocations?: string[];
  onApplyTransferCriteria: (values: TransferEditFormValues) => void;
  filters: TourFilterState;
  onFiltersChange: (next: TourFilterState) => void;
  onClearFilters: () => void;
  showTripCriteria?: boolean;
  className?: string;
}) {
  const f = dict.tourPage.filters;
  const listing = dict.tourPage.listing;

  return (
    <aside className={className}>
      <div className="flex flex-col gap-4">
        {showTripCriteria ? (
          <section className={TOUR_FILTER_CARD}>
            <div className="flex items-start justify-between gap-3">
              <h2 className="font-heading text-base font-semibold leading-tight text-zinc-900 sm:text-lg">
                {f.sidebarTitle}
              </h2>
              <button
                type="button"
                onClick={onClearFilters}
                className="shrink-0 text-xs font-semibold text-zinc-500 transition hover:text-zinc-900"
              >
                {listing.clearAll}
              </button>
            </div>
            <div className="mt-4">
              <TransferListingCriteriaSidebar
                dict={dict}
                lang={lang}
                urlCriteria={urlCriteria}
                initialTransferLocations={initialTransferLocations}
                onApply={onApplyTransferCriteria}
              />
            </div>
          </section>
        ) : null}

        <TourSearchSidebar
          dict={dict}
          lang={lang}
          urlCriteria={{}}
          onApplyListingCriteria={() => { }}
          filters={filters}
          onFiltersChange={onFiltersChange}
          onClearFilters={onClearFilters}
          showTripCriteria={false}
          excludeDurationBuckets={["multi"]}
        />
      </div>
    </aside>
  );
}
