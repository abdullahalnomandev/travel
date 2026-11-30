"use client";

import { useMemo, useState, useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useGetPublicToursQuery } from "@/redux/fetures/tours/publicToursApi";
import { mapApiTourToListing } from "@/lib/tours/public-tours";
import {
  buildTourListingApiParams,
  tourListingParamsKey,
  TOUR_LISTING_PAGE_SIZE,
} from "@/lib/tours/tour-listing-api-params";
import type { PublicToursPageResult } from "@/lib/tours/public-tours";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { cn } from "@/lib/utils";
import TourListingCard from "./TourListingCard";
import TourListingCardSkeleton from "./TourListingCardSkeleton";
import TourSearchFiltersDrawer, {
  TourSearchFiltersButton,
} from "./TourSearchFiltersDrawer";
import TourMobileScrollTop from "./TourMobileScrollTop";
import TourSearchSidebar, { resetTourFilters } from "./TourSearchSidebar";
import { TOUR_PANEL, TOUR_SIDEBAR_STICKY } from "./tour-layout";
import {
  createDefaultTourFilters,
  tourFiltersAreDefault,
  type TourFilterState,
  type TourSortKey,
} from "./tour-listings";
import TourListingCriteriaBar from "./TourListingCriteriaBar";
import {
  buildTourListingSearchQuery,
  parseTourGuestCount,
  parseTourSearchDate,
  parseTourSearchParams,
  type TourSearchParams,
} from "./tour-search";

export default function TourSearchListing({
  dict,
  lang,
  urlSearchParams = {},
  initialPage = 1,
  initialCatalog,
  initialCatalogParamsKey,
  initialTourLocations = [],
}: {
  dict: Dictionary;
  lang: Locale;
  urlSearchParams?: TourSearchParams;
  initialPage?: number;
  initialCatalog?: PublicToursPageResult;
  initialCatalogParamsKey?: string;
  initialTourLocations?: string[];
}) {
  const listing = dict.tourPage.listing;
  const sortLabels = dict.tourPage.sortOptions;
  const router = useRouter();
  const pathname = usePathname();
  const liveSearchParams = useSearchParams();

  const defaultFilters = useMemo(
    () => createDefaultTourFilters(dict),
    [dict],
  );

  const urlCriteria = useMemo(() => {
    if (liveSearchParams.size > 0) {
      return parseTourSearchParams(
        Object.fromEntries(liveSearchParams.entries()),
      );
    }
    return urlSearchParams;
  }, [liveSearchParams, urlSearchParams]);

  const locationFilter = urlCriteria.location?.trim() ?? "";
  const categoryFilter = urlCriteria.category?.trim() ?? "";
  const guestCount = parseTourGuestCount(urlCriteria.guests);
  const urlTextSearch = urlCriteria.q?.trim() ?? "";
  const hasUrlCriteria =
    Boolean(locationFilter)
    || Boolean(categoryFilter)
    || guestCount != null
    || Boolean(urlCriteria.date?.trim());

  const [query, setQuery] = useState(urlTextSearch);
  const [submittedQuery, setSubmittedQuery] = useState(urlTextSearch);

  useEffect(() => {
    setQuery(urlTextSearch);
    setSubmittedQuery(urlTextSearch);
  }, [urlTextSearch]);
  const [sort, setSort] = useState<TourSortKey>("title");
  const [filters, setFilters] = useState<TourFilterState>(defaultFilters);
  const [page, setPage] = useState(initialPage);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const skipPageReset = useRef(true);
  useEffect(() => {
    if (skipPageReset.current) {
      skipPageReset.current = false;
      return;
    }
    setPage(1);
  }, [submittedQuery, filters, sort, locationFilter, categoryFilter, guestCount]);

  const apiParams = useMemo(
    () =>
      buildTourListingApiParams({
        page,
        search: submittedQuery,
        location: locationFilter,
        category: categoryFilter,
        guests: guestCount,
        sort,
        filters,
        dict,
      }),
    [
      page,
      submittedQuery,
      locationFilter,
      categoryFilter,
      guestCount,
      sort,
      filters,
      dict,
    ],
  );

  const { data: response, isFetching, isLoading, isError } = useGetPublicToursQuery(apiParams);

  const paramsMatchInitial =
    Boolean(initialCatalogParamsKey)
    && tourListingParamsKey(apiParams) === initialCatalogParamsKey;

  const hasTextSearch = submittedQuery.trim().length > 0;
  const canUseInitialCatalog = paramsMatchInitial && !hasTextSearch;

  const sortedTours = useMemo(() => {
    if (response?.data !== undefined) {
      return response.data.map((row) => mapApiTourToListing(row as Record<string, unknown>));
    }
    if (canUseInitialCatalog && initialCatalog?.tours) {
      return initialCatalog.tours;
    }
    return [];
  }, [response?.data, canUseInitialCatalog, initialCatalog]);

  const totalTours =
    response?.meta?.total
    ?? (canUseInitialCatalog ? initialCatalog?.meta.total : undefined)
    ?? 0;
  const totalPages =
    response?.meta?.last_page
    ?? (canUseInitialCatalog ? initialCatalog?.meta.last_page : undefined)
    ?? 1;
  const currentPage = response?.meta?.current_page ?? page;
  const showLoading =
    sortedTours.length === 0 && (isLoading || (isFetching && hasTextSearch));

  const sortLabel = sortLabels[sort];

  const hasActiveFilters =
    hasUrlCriteria
    || !tourFiltersAreDefault(filters, dict, {
      query: submittedQuery,
    });

  const clearAll = () => {
    setFilters(resetTourFilters(dict));
    setQuery("");
    setSubmittedQuery("");
    setSort("title");
    setPage(1);
    const tourPath = pathname?.startsWith("/") ? pathname.split("?")[0] : `/${lang}/tour`;
    router.replace(tourPath, { scroll: false });
  };

  const replaceListingUrl = (textSearch: string) => {
    const tourPath = pathname?.startsWith("/") ? pathname.split("?")[0] : `/${lang}/tour`;
    const trimmed = textSearch.trim();
    if (trimmed) {
      const params = new URLSearchParams();
      params.set("q", trimmed);
      router.replace(`${tourPath}?${params.toString()}`, { scroll: false });
      return;
    }
    const qs = buildTourListingSearchQuery({
      location: locationFilter,
      category: categoryFilter,
      date: parseTourSearchDate(urlCriteria.date),
      guests: guestCount ?? undefined,
    });
    router.replace(qs ? `${tourPath}?${qs}` : tourPath, { scroll: false });
  };

  const submitSearch = () => {
    const scrollY = window.scrollY;
    const next = query.trim();
    setSubmittedQuery(next);
    replaceListingUrl(next);
    requestAnimationFrame(() => {
      window.scrollTo({ top: scrollY, behavior: "instant" });
    });
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    submitSearch();
  };

  const applyListingCriteria = (criteria: {
    location: string;
    category: string;
    date?: Date;
    guests: number;
  }) => {
    setPage(1);
    const tourPath = pathname?.startsWith("/") ? pathname.split("?")[0] : `/${lang}/tour`;
    const qs = buildTourListingSearchQuery(criteria, { textSearch: submittedQuery });
    router.replace(qs ? `${tourPath}?${qs}` : tourPath, { scroll: false });
  };

  return (
    <>
      <div className="flex w-full flex-col gap-6">
        <TourListingCriteriaBar
          dict={dict}
          lang={lang}
          urlCriteria={urlCriteria}
          initialTourLocations={initialTourLocations}
          onApply={applyListingCriteria}
          className="lg:hidden"
        />

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          <div
            className={`order-2 hidden w-full shrink-0 lg:block lg:order-1 lg:w-[300px] ${TOUR_SIDEBAR_STICKY}`}
          >
            <TourSearchSidebar
              dict={dict}
              lang={lang}
              urlCriteria={urlCriteria}
              initialTourLocations={initialTourLocations}
              onApplyListingCriteria={applyListingCriteria}
              filters={filters}
              onFiltersChange={setFilters}
              onClearFilters={clearAll}
              showTripCriteria
            />
          </div>

          <TourSearchFiltersDrawer
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            dict={dict}
            lang={lang}
            urlCriteria={urlCriteria}
            initialTourLocations={initialTourLocations}
            onApplyListingCriteria={applyListingCriteria}
            filters={filters}
            onFiltersChange={setFilters}
            onClearFilters={clearAll}
            resultsCount={totalTours}
          />

          <div className={`min-w-0 flex-1 ${TOUR_PANEL} order-1 p-5 sm:p-6 lg:order-2 lg:p-8`}>
            <div className="space-y-5 border-b border-zinc-100 bg-white pb-6">
              <form
                onSubmit={handleSearch}
                className="flex overflow-hidden rounded-full border border-zinc-200 bg-zinc-50/50 shadow-sm ring-1 ring-zinc-100"
              >
                <div className="relative min-w-0 flex-1">
                  <Search
                    className="pointer-events-none absolute left-5 top-1/2 size-[18px] -translate-y-1/2 text-zinc-400"
                    aria-hidden
                  />
                  <input
                    type="text"
                    enterKeyHint="search"
                    role="searchbox"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={listing.searchPlaceholder}
                    className="h-[52px] w-full scroll-mt-28 border-0 bg-transparent pl-12 pr-4 text-sm text-zinc-900 outline-none"
                  />
                </div>
                <Button
                  type="submit"
                  variant="accent"
                  className="h-[52px] shrink-0 rounded-none rounded-r-full px-8 text-sm font-semibold shadow-none hover:translate-y-0"
                >
                  {listing.searchButton}
                </Button>
              </form>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm text-zinc-600">
                  {listing.toursFound.replace("{count}", String(totalTours))}
                  {hasActiveFilters ? (
                    <>
                      {" "}
                      <button
                        type="button"
                        onClick={clearAll}
                        className="font-semibold text-[var(--accent)] hover:underline cursor-pointer"
                      >
                        {listing.clearAll}
                      </button>
                    </>
                  ) : null}
                </p>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <TourSearchFiltersButton
                    className="lg:hidden"
                    label={dict.tourPage.filters.sidebarTitle}
                    active={hasActiveFilters}
                    onClick={() => setFiltersOpen(true)}
                  />
                  <DropdownMenu>
                    <DropdownMenuTrigger className="inline-flex items-center gap-1.5 text-sm text-zinc-600">
                      <ArrowUpDown className="size-4 text-zinc-400" aria-hidden />
                      {listing.sortBy}{" "}
                      <span className="font-semibold text-zinc-900">{sortLabel}</span>
                      <ChevronDown className="size-4 text-zinc-400" aria-hidden />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" variant="light" className="min-w-[180px]">
                      {(
                        [
                          ["title", sortLabels.title],
                          ["priceAsc", sortLabels.priceAsc],
                          ["priceDesc", sortLabels.priceDesc],
                          ["rating", sortLabels.rating],
                        ] as const
                      ).map(([key, label]) => (
                        <DropdownMenuItem
                          key={key}
                          variant="light"
                          onClick={() => setSort(key)}
                          className={sort === key ? "font-semibold" : undefined}
                        >
                          {label}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </div>

            {isError && sortedTours.length === 0 ? (
              <p className="py-16 text-center text-sm text-red-600">
                Could not load tours. Check that the API is running and refresh the page.
              </p>
            ) : showLoading ? (
              <ul
                className="mt-8 grid gap-6 sm:grid-cols-2 sm:gap-7 xl:grid-cols-3"
                aria-busy="true"
                aria-label="Loading tours"
              >
                {Array.from({ length: TOUR_LISTING_PAGE_SIZE }, (_, i) => (
                  <li key={i}>
                    <TourListingCardSkeleton />
                  </li>
                ))}
              </ul>
            ) : sortedTours.length === 0 ? (
              <p className="py-16 text-center text-sm text-zinc-500">
                {listing.noResults}
              </p>
            ) : (
              <>
                <ul
                  className={cn(
                    "mt-8 grid gap-6 sm:grid-cols-2 sm:gap-7 xl:grid-cols-3",
                    isFetching && "opacity-60 transition-opacity",
                  )}
                  aria-busy={isFetching}
                >
                  {sortedTours.map((tour) => (
                    <li key={tour.id}>
                      <TourListingCard tour={tour} dict={dict} lang={lang} />
                    </li>
                  ))}
                </ul>

                {totalPages > 1 ? (
                  <nav
                    className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-zinc-100 pt-8 sm:flex-row"
                    aria-label="Tour results pages"
                  >
                    <p className="text-xs text-zinc-500">
                      Page{" "}
                      <span className="font-semibold text-zinc-800">{currentPage}</span> of{" "}
                      <span className="font-semibold text-zinc-800">{totalPages}</span>
                      <span className="hidden sm:inline">
                        {" "}
                        · {TOUR_LISTING_PAGE_SIZE} per page
                      </span>
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={currentPage <= 1 || isFetching}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition cursor-pointer hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft className="size-4" aria-hidden />
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={currentPage >= totalPages || isFetching}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className="inline-flex h-9 items-center gap-1 rounded-full border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                      >
                        Next
                        <ChevronRight className="size-4" aria-hidden />
                      </button>
                    </div>
                  </nav>
                ) : null}
              </>
            )}
          </div>
        </div>
      </div>
      <TourMobileScrollTop />
    </>
  );
}
