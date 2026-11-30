"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ArrowUpDown, ChevronDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { useGetPublicToursQuery } from "@/redux/fetures/tours/publicToursApi";
import { mapApiTourToListing } from "@/lib/tours/public-tours";
import type { PublicToursPageResult } from "@/lib/tours/public-tours";
import {
  buildTransferListingApiParams,
  TOUR_LISTING_PAGE_SIZE,
  transferListingParamsKey,
} from "@/lib/transfers/transfer-listing-api-params";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Dictionary, Locale } from "@/lib/dictionaries";
import { localeHref } from "@/lib/locale-href";
import { cn } from "@/lib/utils";
import TourListingCard from "@/components/tour/TourListingCard";
import TourListingCardSkeleton from "@/components/tour/TourListingCardSkeleton";
import TourMobileScrollTop from "@/components/tour/TourMobileScrollTop";
import { TOUR_PANEL, TOUR_SIDEBAR_STICKY } from "@/components/tour/tour-layout";
import {
  createDefaultTourFilters,
  tourFiltersAreDefault,
  type TourFilterState,
  type TourSortKey,
} from "@/components/tour/tour-listings";
import TransferListingCriteriaBar from "@/components/transfer/TransferListingCriteriaBar";
import TransferSearchFiltersDrawer, {
  TourSearchFiltersButton,
} from "@/components/transfer/TransferSearchFiltersDrawer";
import TransferSearchSidebar from "@/components/transfer/TransferSearchSidebar";
import {
  buildTransportSearchHref,
  buildTransportTourDetailHref,
  parseTransferSearchParams,
  type TransferEditFormValues,
  type TransferSearchParams,
} from "@/components/transfer/transfer-search";
import { parseTransferDurationBucket } from "@/lib/transfers/transfer-duration-buckets";
import { transferApiDateFromDate } from "@/lib/transfers/transfer-api-date";
import { useTransferOutboundDates } from "@/lib/transfers/use-transfer-route-search";
import { parseIsoToDate } from "@/components/transfer/transfer-search";

function transportPath(pathname: string | null, lang: Locale): string {
  if (pathname?.startsWith("/")) return pathname.split("?")[0];
  return localeHref(lang, "/transport");
}

export default function TransportSearchListing({
  dict,
  lang,
  urlSearchParams = {},
  initialPage = 1,
  initialCatalog,
  initialCatalogParamsKey,
  initialTransferLocations = [],
}: {
  dict: Dictionary;
  lang: Locale;
  urlSearchParams?: TransferSearchParams;
  initialPage?: number;
  initialCatalog?: PublicToursPageResult;
  initialCatalogParamsKey?: string;
  initialTransferLocations?: string[];
}) {
  const listing = dict.tourPage.listing;
  const transferListing = dict.transferPage.listing;
  const sortLabels = dict.tourPage.sortOptions;
  const router = useRouter();
  const pathname = usePathname();
  const liveSearchParams = useSearchParams();

  const defaultFilters = useMemo(() => createDefaultTourFilters(dict), [dict]);

  const urlCriteria = useMemo(() => {
    if (liveSearchParams.size > 0) {
      return parseTransferSearchParams(
        Object.fromEntries(liveSearchParams.entries()),
      );
    }
    return urlSearchParams;
  }, [liveSearchParams, urlSearchParams]);

  const urlTextSearch = urlCriteria.q?.trim() ?? "";
  const hasUrlCriteria =
    Boolean(urlCriteria.from?.trim())
    || Boolean(urlCriteria.to?.trim())
    || Boolean(urlCriteria.pickup?.trim())
    || Boolean(urlCriteria.passengers?.trim())
    || Boolean(urlCriteria.mode?.trim())
    || Boolean(urlTextSearch);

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

  useEffect(() => {
    const bucket = parseTransferDurationBucket(urlCriteria.duration);
    if (!bucket) return;
    setFilters((prev) =>
      prev.durationBuckets.includes(bucket)
        ? prev
        : { ...prev, durationBuckets: [bucket] },
    );
  }, [urlCriteria.duration]);

  const skipPageReset = useRef(true);
  useEffect(() => {
    if (skipPageReset.current) {
      skipPageReset.current = false;
      return;
    }
    setPage(1);
  }, [submittedQuery, filters, sort, urlCriteria.from, urlCriteria.to, urlCriteria.pickup, urlCriteria.passengers]);

  const apiParams = useMemo(
    () =>
      buildTransferListingApiParams({
        page,
        search: submittedQuery,
        transfer: urlCriteria,
        sort,
        filters,
        dict,
      }),
    [page, submittedQuery, urlCriteria, sort, filters, dict],
  );

  const { data: response, isFetching, isLoading, isError } = useGetPublicToursQuery(apiParams);

  const paramsMatchInitial =
    Boolean(initialCatalogParamsKey)
    && transferListingParamsKey(apiParams) === initialCatalogParamsKey;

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
    || !tourFiltersAreDefault(filters, dict, { query: submittedQuery });

  const basePath = transportPath(pathname, lang);

  const routeFrom = urlCriteria.from?.trim() ?? "";
  const routeTo = urlCriteria.to?.trim() ?? "";
  const { dates: routeBookableDates, loading: routeDatesLoading } =
    useTransferOutboundDates(routeFrom, routeTo);

  useEffect(() => {
    const pickupParam = urlCriteria.pickup?.trim();
    if (!pickupParam || !routeFrom || !routeTo || routeDatesLoading) return;
    if (routeBookableDates.length === 0) return;

    const parsed = parseIsoToDate(pickupParam);
    if (!parsed) return;
    const key = transferApiDateFromDate(parsed);
    if (routeBookableDates.includes(key)) return;

    const params = new URLSearchParams(liveSearchParams.toString());
    params.delete("pickup");
    const qs = params.toString();
    router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
  }, [
    urlCriteria.pickup,
    routeFrom,
    routeTo,
    routeBookableDates,
    routeDatesLoading,
    liveSearchParams,
    basePath,
    router,
  ]);

  const clearAll = () => {
    setFilters(createDefaultTourFilters(dict));
    setQuery("");
    setSubmittedQuery("");
    setSort("title");
    setPage(1);
    router.replace(basePath, { scroll: false });
  };

  const replaceListingUrl = (textSearch: string) => {
    const trimmed = textSearch.trim();
    const params = new URLSearchParams(liveSearchParams.toString());
    if (trimmed) {
      params.set("q", trimmed);
    } else {
      params.delete("q");
    }
    const qs = params.toString();
    router.replace(qs ? `${basePath}?${qs}` : basePath, { scroll: false });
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

  const applyTransferCriteria = (values: TransferEditFormValues) => {
    setPage(1);
    let href = buildTransportSearchHref(lang, values);
    if (submittedQuery.trim()) {
      const u = new URL(href, "http://localhost");
      u.searchParams.set("q", submittedQuery.trim());
      href = `${u.pathname}${u.search}`;
    }
    router.replace(href, { scroll: false });
  };

  return (
    <>
      <div className="flex w-full flex-col gap-6">
        <TransferListingCriteriaBar
          dict={dict}
          lang={lang}
          urlCriteria={urlCriteria}
          initialTransferLocations={initialTransferLocations}
          onApply={applyTransferCriteria}
          className="lg:hidden"
        />

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start lg:gap-8">
          <div
            className={`order-2 hidden w-full shrink-0 lg:block lg:order-1 lg:w-[300px] ${TOUR_SIDEBAR_STICKY}`}
          >
            <TransferSearchSidebar
              dict={dict}
              lang={lang}
              urlCriteria={urlCriteria}
              initialTransferLocations={initialTransferLocations}
              onApplyTransferCriteria={applyTransferCriteria}
              filters={filters}
              onFiltersChange={setFilters}
              onClearFilters={clearAll}
              showTripCriteria
            />
          </div>

          <TransferSearchFiltersDrawer
            open={filtersOpen}
            onClose={() => setFiltersOpen(false)}
            dict={dict}
            lang={lang}
            urlCriteria={urlCriteria}
            initialTransferLocations={initialTransferLocations}
            onApplyTransferCriteria={applyTransferCriteria}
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
                    placeholder={transferListing.searchPlaceholder}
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
                  {transferListing.transfersFound.replace("{count}", String(totalTours))}
                  {hasActiveFilters ? (
                    <>
                      {" "}
                      <button
                        type="button"
                        onClick={clearAll}
                        className="cursor-pointer font-semibold text-[var(--accent)] hover:underline"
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
                {dict.transferPage.loadError ?? "Could not load transfers. Please try again."}
              </p>
            ) : showLoading ? (
              <ul
                className="mt-8 grid gap-6 sm:grid-cols-2 sm:gap-7 xl:grid-cols-3"
                aria-busy="true"
              >
                {Array.from({ length: TOUR_LISTING_PAGE_SIZE }, (_, i) => (
                  <li key={i}>
                    <TourListingCardSkeleton />
                  </li>
                ))}
              </ul>
            ) : sortedTours.length === 0 ? (
              <p className="py-16 text-center text-sm text-zinc-500">
                {dict.transferPage.emptyBody ?? listing.noResults}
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
                      <TourListingCard
                        tour={tour}
                        dict={dict}
                        lang={lang}
                        linkHref={buildTransportTourDetailHref(lang, tour, urlCriteria)}
                      />
                    </li>
                  ))}
                </ul>

                {totalPages > 1 ? (
                  <nav
                    className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-zinc-100 pt-8 sm:flex-row"
                    aria-label="Transfer results pages"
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
                        className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <ChevronLeft className="size-4" aria-hidden />
                        Prev
                      </button>
                      <button
                        type="button"
                        disabled={currentPage >= totalPages || isFetching}
                        onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                        className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-full border border-zinc-200 px-3 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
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
