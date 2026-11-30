import type { Dictionary } from "@/lib/dictionaries";
import type { TourSearchParams } from "./tour-search";

export type TourDurationBucket = "0-2" | "2-4" | "4-8" | "fullday" | "multi";

import type { PromotionalTag } from "@/lib/tours/promotional-tag";
import type { TourGallerySlide } from "@/lib/tours/tour-gallery-slides";

export type { PromotionalTag };

export type TourListing = {
  id: string;
  slug?: string;
  title: string;
  location: string;
  durationLabel: string;
  durationBucket: TourDurationBucket;
  price: number;
  /** Pre-discount listing price when a product discount is active */
  originalPrice?: number;
  discount?: { type?: string; value?: number; amount?: number } | null;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  category?: string;
  /** ISO 4217 code from API (e.g. USD) */
  currencyCode?: string;
  /** Optional gallery; detail page falls back to [imageUrl] */
  images?: string[];
  /** Optional overview bullets on detail page */
  highlights?: string[];
  /** Corner ribbon (admin manual promo tag) */
  promotionalTag?: PromotionalTag;
  /** YouTube embed URLs for listing video button / lightbox */
  youtubeEmbedUrls?: string[];
  /** Full gallery (images + YouTube) for listing lightbox */
  gallerySlides?: TourGallerySlide[];
};

export type TourSortKey = "title" | "priceAsc" | "priceDesc" | "rating";

export function getTourPriceBounds(dict: Dictionary) {
  return {
    min: dict.tourPage.priceFilter.min,
    max: dict.tourPage.priceFilter.max,
  };
}

/** Locale-aware catalog; swap source to dashboard fetch later */
export function getDefaultTourListings(dict: Dictionary): TourListing[] {
  return dict.tourPage.defaultTours.map((t) => ({
    id: t.id,
    title: t.title,
    location: t.location,
    durationLabel: t.durationLabel,
    durationBucket: t.durationBucket as TourDurationBucket,
    price: t.price,
    rating: t.rating,
    reviewCount: t.reviewCount,
    imageUrl: t.imageUrl,
    category: t.category,
  }));
}

export function sortTourListings(
  tours: TourListing[],
  sort: TourSortKey,
): TourListing[] {
  const copy = [...tours];
  switch (sort) {
    case "priceAsc":
      return copy.sort((a, b) => a.price - b.price);
    case "priceDesc":
      return copy.sort((a, b) => b.price - a.price);
    case "rating":
      return copy.sort(
        (a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount,
      );
    case "title":
    default:
      return copy.sort((a, b) => a.title.localeCompare(b.title));
  }
}

export function filterTourListings(
  tours: TourListing[],
  options: {
    query: string;
    priceMin: number;
    priceMax: number;
    starFilters: number[];
    durationBuckets: TourDurationBucket[];
  },
): TourListing[] {
  const q = options.query.trim().toLowerCase();

  return tours.filter((tour) => {
    if (tour.price < options.priceMin || tour.price > options.priceMax) {
      return false;
    }

    if (options.starFilters.length > 0) {
      const rounded = Math.round(tour.rating);
      if (!options.starFilters.includes(rounded)) return false;
    }

    if (
      options.durationBuckets.length > 0 &&
      !options.durationBuckets.includes(tour.durationBucket)
    ) {
      return false;
    }

    if (!q) return true;

    const haystack = [tour.title, tour.location, tour.category ?? ""]
      .join(" ")
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function createDefaultTourFilters(dict: Dictionary) {
  const { min, max } = getTourPriceBounds(dict);
  return {
    priceMin: min,
    priceMax: max,
    starFilters: [] as number[],
    durationBuckets: [] as TourDurationBucket[],
  };
}

export type TourFilterState = ReturnType<typeof createDefaultTourFilters>;

export function tourFiltersAreDefault(
  filters: TourFilterState,
  dict: Dictionary,
  options?: { query?: string },
): boolean {
  const defaults = createDefaultTourFilters(dict);
  const query = options?.query?.trim() ?? "";
  return (
    query.length === 0 &&
    filters.priceMin === defaults.priceMin &&
    filters.priceMax === defaults.priceMax &&
    filters.starFilters.length === 0 &&
    filters.durationBuckets.length === 0
  );
}

/** @deprecated URL params reserved for future pre-fill only */
export type { TourSearchParams };
