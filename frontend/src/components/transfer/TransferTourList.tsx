"use client";

import Image from "next/image";
import { Loader2, Users } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Dictionary } from "@/lib/dictionaries";
import { buildTransferListingApiParams } from "@/lib/transfers/transfer-listing-params";
import { mapApiTourToListing } from "@/lib/tours/public-tours";
import { useGetPublicToursQuery } from "@/redux/fetures/tours/publicToursApi";
import { cn } from "@/lib/utils";
import { formatTransferEur } from "./transfer-trip";
import type { TransferSearchParams } from "./transfer-search";
import TourListingCardSkeleton from "@/components/tour/TourListingCardSkeleton";

export type TransferTourOption = {
  id: string;
  slug?: string;
  title: string;
  imageUrl: string;
  price: number;
  originalPrice?: number;
  currencyCode: string;
  maxGuests?: number;
};

function mapRowsToOptions(rows: unknown[]): TransferTourOption[] {
  return rows.map((row) => {
    const listing = mapApiTourToListing(row as Record<string, unknown>);
    const raw = row as Record<string, unknown>;
    const maxGuests = raw.max_guests != null ? Number(raw.max_guests) : undefined;

    return {
      id: listing.id,
      slug: listing.slug,
      title: listing.title,
      imageUrl: listing.imageUrl,
      price: listing.price,
      originalPrice: listing.originalPrice,
      currencyCode: listing.currencyCode,
      maxGuests: Number.isFinite(maxGuests) ? maxGuests : undefined,
    };
  });
}

function transferParamsKey(params: TransferSearchParams): string {
  return JSON.stringify(params);
}

export default function TransferTourList({
  dict,
  params,
  selectedId,
  onSelect,
}: {
  dict: Dictionary;
  params: TransferSearchParams;
  selectedId: string;
  onSelect: (tour: TransferTourOption) => void;
}) {
  const tp = dict.transferPage;
  const paramsKey = transferParamsKey(params);
  const [page, setPage] = useState(1);
  const [tours, setTours] = useState<TransferTourOption[]>([]);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  const apiParams = useMemo(
    () => buildTransferListingApiParams(params, page),
    [params, page],
  );

  const { data, isLoading, isFetching, isError } = useGetPublicToursQuery(apiParams);

  const lastPage = data?.meta?.last_page ?? 1;
  const hasMore = page < lastPage;

  useEffect(() => {
    setPage(1);
    setTours([]);
  }, [paramsKey]);

  useEffect(() => {
    const rows = data?.data;
    if (!rows?.length && page === 1 && !isFetching) {
      setTours([]);
      return;
    }
    if (!rows?.length) return;

    const mapped = mapRowsToOptions(rows);
    setTours((prev) => {
      if (page === 1) return mapped;
      const seen = new Set(prev.map((t) => t.id));
      const next = mapped.filter((t) => !seen.has(t.id));
      return next.length ? [...prev, ...next] : prev;
    });
  }, [data?.data, page, isFetching]);

  const loadNextPage = useCallback(() => {
    if (!hasMore || isFetching) return;
    setPage((p) => p + 1);
  }, [hasMore, isFetching]);

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadNextPage();
      },
      { rootMargin: "240px", threshold: 0 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, loadNextPage, tours.length]);

  const initialLoading = isLoading && page === 1 && tours.length === 0;

  if (initialLoading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <TourListingCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (isError && tours.length === 0) {
    return (
      <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
        {tp.loadError ?? "Could not load transfers. Please try again."}
      </p>
    );
  }

  if (tours.length === 0) {
    return (
      <div className="rounded-2xl border border-zinc-200 bg-white px-6 py-12 text-center shadow-sm">
        <p className="text-lg font-semibold text-zinc-900">{tp.emptyTitle ?? "No transfers found"}</p>
        <p className="mt-2 text-sm text-zinc-600">
          {tp.emptyBody ?? "Try different locations or check back after the next Bókun sync."}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-3">
        {tours.map((tour) => {
          const isSelected = tour.id === selectedId;
          return (
            <li key={tour.id}>
              <button
                type="button"
                onClick={() => onSelect(tour)}
                className={cn(
                  "flex w-full gap-4 rounded-2xl border bg-white p-4 text-left shadow-sm transition",
                  isSelected
                    ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/20"
                    : "border-zinc-200 hover:border-zinc-300",
                )}
              >
                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl bg-zinc-100">
                  <Image
                    src={tour.imageUrl}
                    alt={tour.title}
                    fill
                    className="object-cover"
                    sizes="112px"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-base font-bold text-zinc-900">{tour.title}</p>
                  {tour.maxGuests ? (
                    <p className="mt-1 flex items-center gap-1 text-xs text-zinc-500">
                      <Users className="h-3.5 w-3.5" />
                      {tp.upTo} {tour.maxGuests}
                    </p>
                  ) : null}
                  <p className="mt-2 text-sm font-semibold text-zinc-900">
                    {tour.originalPrice && tour.originalPrice > tour.price ? (
                      <span className="inline-flex flex-wrap items-baseline gap-x-1.5">
                        <span className="text-xs font-medium text-zinc-400 line-through">
                          {formatTransferEur(tour.currencyCode, tour.originalPrice)}
                        </span>
                        <span>{formatTransferEur(tour.currencyCode, tour.price)}</span>
                      </span>
                    ) : (
                      formatTransferEur(tour.currencyCode, tour.price)
                    )}
                  </p>
                </div>
              </button>
            </li>
          );
        })}
      </ul>

      {hasMore ? (
        <div
          ref={loadMoreRef}
          className="flex items-center justify-center py-4"
          aria-hidden={!isFetching}
        >
          {isFetching ? (
            <Loader2 className="h-6 w-6 animate-spin text-zinc-400" aria-label="Loading more" />
          ) : (
            <span className="h-6" />
          )}
        </div>
      ) : null}
    </div>
  );
}
