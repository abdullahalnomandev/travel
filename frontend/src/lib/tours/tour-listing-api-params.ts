import {
  createDefaultTourFilters,
  type TourDurationBucket,
  type TourFilterState,
  type TourSortKey,
} from "@/components/tour/tour-listings";
import type { Dictionary } from "@/lib/dictionaries";

export const TOUR_LISTING_PAGE_SIZE = 12;

function durationBucketToApi(bucket: TourDurationBucket): string {
  return bucket === "multi" ? "multiday" : bucket;
}

export function tourSortToApi(sort: TourSortKey): { sort: string; dir: "asc" | "desc" } {
  switch (sort) {
    case "priceAsc":
      return { sort: "price", dir: "asc" };
    case "priceDesc":
      return { sort: "price", dir: "desc" };
    case "rating":
      return { sort: "rating", dir: "desc" };
    case "title":
    default:
      return { sort: "title", dir: "asc" };
  }
}

export type TourListingApiParamsInput = {
  page: number;
  search?: string;
  location?: string;
  category?: string;
  guests?: number;
  sort: TourSortKey;
  filters: TourFilterState;
  dict: Dictionary;
};

/** Query object for GET /tours (Laravel pagination + filters). */
export function buildTourListingApiParams({
  page,
  search,
  location,
  category,
  guests,
  sort,
  filters,
  dict,
}: TourListingApiParamsInput): Record<string, string | number> {
  const defaults = createDefaultTourFilters(dict);
  const textSearch = search?.trim() ?? "";
  const { sort: sortKey, dir } =
    textSearch && sort === "title"
      ? { sort: "relevance", dir: "desc" as const }
      : tourSortToApi(sort);

  const params: Record<string, string | number> = {
    kind: "tour",
    page: Math.max(1, page),
    per_page: TOUR_LISTING_PAGE_SIZE,
    sort: sortKey,
    dir,
  };

  if (textSearch) params.search = textSearch;

  const loc = location?.trim();
  if (loc) params.location = loc;

  const cat = category?.trim();
  if (cat) params.category = cat;

  if (guests != null && guests > 0) {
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

  if (filters.durationBuckets.length > 0) {
    params.durations = filters.durationBuckets.map(durationBucketToApi).join(",");
  }

  return params;
}

/** Stable key so server prefetch and client RTK query args can be compared. */
export function tourListingParamsKey(params: Record<string, string | number>): string {
  const sorted = Object.keys(params)
    .sort()
    .reduce<Record<string, string | number>>((acc, key) => {
      acc[key] = params[key];
      return acc;
    }, {});
  return JSON.stringify(sorted);
}
