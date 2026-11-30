import type { TransferSearchParams } from "@/components/transfer/transfer-search";
import { pickupParamToApiDate } from "@/lib/transfers/pickup-param-to-api-date";
import { parseTransferDurationBucket } from "@/lib/transfers/transfer-duration-buckets";
import {
  createDefaultTourFilters,
  type TourDurationBucket,
  type TourFilterState,
  type TourSortKey,
} from "@/components/tour/tour-listings";
import type { Dictionary } from "@/lib/dictionaries";
import { TOUR_LISTING_PAGE_SIZE, tourListingParamsKey, tourSortToApi } from "@/lib/tours/tour-listing-api-params";

export { TOUR_LISTING_PAGE_SIZE, tourListingParamsKey as transferListingParamsKey };

function durationBucketToApi(bucket: TourDurationBucket): string {
  return bucket === "multi" ? "multiday" : bucket;
}

export type TransferListingApiParamsInput = {
  page: number;
  search?: string;
  transfer: TransferSearchParams;
  sort: TourSortKey;
  filters: TourFilterState;
  dict: Dictionary;
};

export function buildTransferListingApiParams({
  page,
  search,
  transfer,
  sort,
  filters,
  dict,
}: TransferListingApiParamsInput): Record<string, string | number> {
  const defaults = createDefaultTourFilters(dict);
  const textSearch = search?.trim() ?? "";
  const { sort: sortKey, dir } =
    textSearch && sort === "title" ? { sort: "relevance", dir: "desc" as const } : tourSortToApi(sort);

  const params: Record<string, string | number> = {
    kind: "transport",
    page: Math.max(1, page),
    per_page: TOUR_LISTING_PAGE_SIZE,
    sort: sortKey,
    dir,
  };

  if (textSearch) params.search = textSearch;

  const from = transfer.from?.trim();
  if (from) params.location = from;

  const to = transfer.to?.trim();
  if (to) params.to = to;

  const availableDate = pickupParamToApiDate(transfer.pickup);
  if (availableDate) {
    params.available_date = availableDate;
  }

  const guests = transfer.passengers ? Number.parseInt(transfer.passengers, 10) : NaN;
  if (Number.isFinite(guests) && guests > 0) {
    params.guests = guests;
  }

  if (filters.priceMin > defaults.priceMin) {
    params.min_price = Math.round(filters.priceMin * 100);
  }
  if (filters.priceMax < defaults.priceMax) {
    params.max_price = Math.round(filters.priceMax * 100);
  }

  if (filters.starFilters.length > 0) {
    params.ratings = filters.starFilters.join(",");
  }

  const durationBuckets = [...filters.durationBuckets];
  if (transfer.mode === "hourly") {
    const fromUrl = parseTransferDurationBucket(transfer.duration);
    if (fromUrl && !durationBuckets.includes(fromUrl)) {
      durationBuckets.push(fromUrl);
    }
  }
  if (durationBuckets.length > 0) {
    params.durations = durationBuckets.map(durationBucketToApi).join(",");
  }

  return params;
}
