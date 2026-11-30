import type { TourListing, TourDurationBucket } from "@/components/tour/tour-listings";
import { parsePromotionalTag } from "@/lib/tours/promotional-tag";
import {
  slidesFromApiTour,
  tourYoutubeEmbedsFromApi,
  type TourGallerySlide,
} from "@/lib/tours/tour-gallery-slides";
import { checkoutCurrencyCode } from "@/lib/currency";
import { getApiBaseUrl } from "@/lib/api/base-url";
import { listingDisplayPrices } from "@/utils/tourPublic";
import { resolveStorageUrl } from "@/utils/storageUrl";

/** Next.js cache tag for all public tour list fetches (ISR). */
export const PUBLIC_TOURS_CACHE_TAG = "public-tours";

const DEFAULT_REVALIDATE_SECONDS = 300;

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1523906834658-6e24ef2386f9?q=80&w=800&auto=format&fit=crop";

export type PublicToursQuery = {
  page?: number;
  per_page?: number;
  search?: string;
  sort?: string;
  dir?: string;
  kind?: string;
  location?: string;
  category?: string;
  guests?: number;
  min_price?: number;
  max_price?: number;
  ratings?: string;
  durations?: string;
  duration?: string;
};

export type PublicToursMeta = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type PublicToursPageResult = {
  tours: TourListing[];
  meta: PublicToursMeta;
};

function inferDurationBucket(duration: string): TourDurationBucket {
  const value = (duration || "").toLowerCase();
  const hours = Number.parseFloat(value.replace(/[^\d.]/g, ""));

  if (value.includes("multi") || (value.includes("day") && hours >= 2)) return "multi";
  if (value.includes("full")) return "fullday";
  if (Number.isFinite(hours)) {
    if (hours <= 2) return "0-2";
    if (hours <= 4) return "2-4";
    if (hours <= 8) return "4-8";
    return "fullday";
  }
  return "2-4";
}

function resolveGallerySlides(
  tour: Record<string, unknown>,
  coverUrl: string,
): TourGallerySlide[] {
  const slides = slidesFromApiTour(tour).map((slide): TourGallerySlide => {
    if (slide.type === "image") {
      return {
        type: "image",
        src: resolveStorageUrl(slide.src) || slide.src,
      };
    }
    return {
      ...slide,
      thumbnailUrl: resolveStorageUrl(slide.thumbnailUrl) || slide.thumbnailUrl,
    };
  });

  if (slides.length > 0) {
    return slides;
  }

  return coverUrl ? [{ type: "image", src: coverUrl }] : [];
}

export function mapApiTourToListing(tour: Record<string, unknown>): TourListing {
  const imageRaw = tour.image as string | undefined;
  const imageUrl = resolveStorageUrl(imageRaw) || FALLBACK_IMAGE;
  const display = listingDisplayPrices(tour);
  const price = Number.isFinite(display.price) ? display.price : 0;
  const rating = Number(tour.rating ?? tour.avg_rating ?? 0);
  const reviewCount = Number(tour.reviews ?? tour.reviews_count ?? 0);
  const durationLabel = String(tour.duration ?? "—");

  const slugRaw = tour.slug;
  const slug =
    typeof slugRaw === "string" && slugRaw.trim() !== ""
      ? slugRaw.trim()
      : undefined;

  return {
    id: String(tour.id),
    slug,
    currencyCode: checkoutCurrencyCode(tour.currency as string),
    title: String(tour.title ?? ""),
    location: String(tour.location ?? "—"),
    durationLabel,
    durationBucket: inferDurationBucket(durationLabel),
    price,
    originalPrice: display.originalPrice,
    discount: display.discount ?? undefined,
    rating: Math.round(rating),
    reviewCount,
    imageUrl,
    category: tour.category ? String(tour.category) : undefined,
    promotionalTag: parsePromotionalTag(tour),
    youtubeEmbedUrls: tourYoutubeEmbedsFromApi(tour),
    gallerySlides: resolveGallerySlides(tour, imageUrl),
  };
}

function parsePublicToursMeta(json: Record<string, unknown>): PublicToursMeta {
  const meta = (json.meta ?? {}) as Record<string, number>;
  return {
    current_page: meta.current_page ?? 1,
    last_page: meta.last_page ?? 1,
    per_page: meta.per_page ?? 10,
    total: meta.total ?? 0,
  };
}

async function fetchPublicToursResponse(
  path: string,
  tags: string[] = [PUBLIC_TOURS_CACHE_TAG],
): Promise<{ rows: unknown[]; meta: PublicToursMeta }> {
  const url = `${getApiBaseUrl()}${path}`;

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: {
      tags,
      revalidate: DEFAULT_REVALIDATE_SECONDS,
    },
  });

  if (!res.ok) {
    console.error(`[public-tours] ${res.status} ${url}`);
    return {
      rows: [],
      meta: { current_page: 1, last_page: 1, per_page: 10, total: 0 },
    };
  }

  const json = (await res.json()) as Record<string, unknown>;
  const rows = Array.isArray(json)
    ? json
    : Array.isArray(json?.data)
      ? json.data
      : [];

  return { rows, meta: parsePublicToursMeta(json) };
}

function buildPublicToursQueryString(query: PublicToursQuery): string {
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value != null && value !== "") params.set(key, String(value));
  });
  return params.toString();
}

/** GET /tours (paginated public catalog). */
export async function fetchPublicToursPage(
  query: PublicToursQuery = {},
): Promise<PublicToursPageResult> {
  const qs = buildPublicToursQueryString(query);
  const path = `/tours${qs ? `?${qs}` : ""}`;
  const { rows, meta } = await fetchPublicToursResponse(path);
  return {
    tours: rows.map((row) => mapApiTourToListing(row as Record<string, unknown>)),
    meta,
  };
}

export async function fetchPublicTours(
  query: PublicToursQuery = {},
): Promise<TourListing[]> {
  const page = await fetchPublicToursPage(query);
  return page.tours;
}

/** Home carousel: latest published tours from the public index. */
export async function fetchHomeTourDeals(limit = 6): Promise<TourListing[]> {
  return fetchPublicTours({ page: 1, per_page: limit, kind: "tour" });
}

/** Home transfer carousel — transport / transfer products only. */
export async function fetchHomeTransferDeals(limit = 10): Promise<TourListing[]> {
  return fetchPublicTours({ page: 1, per_page: limit, kind: "transport" });
}

/** GET /tours/featured — same cache tag so admin revalidation refreshes both. */
export async function fetchFeaturedTourListings(limit = 6): Promise<TourListing[]> {
  const { rows } = await fetchPublicToursResponse(`/tours/featured?limit=${limit}`);
  return rows.map((row) => mapApiTourToListing(row as Record<string, unknown>));
}

export type TourFacetsPayload = {
  locations?: string[];
  transfer_locations?: string[];
  transfer_durations?: string[];
  categories?: string[];
};

/** GET /tours/facets — location/category pickers on the home hero. */
export async function fetchTourFacets(): Promise<TourFacetsPayload> {
  const url = `${getApiBaseUrl()}/tours/facets`;

  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: {
      tags: [PUBLIC_TOURS_CACHE_TAG],
      revalidate: DEFAULT_REVALIDATE_SECONDS,
    },
  });

  if (!res.ok) {
    console.error(`[public-tours] facets ${res.status} ${url}`);
    return {};
  }

  const json = (await res.json()) as { data?: TourFacetsPayload };
  const data = json?.data ?? json;
  return {
    locations: Array.isArray(data?.locations) ? data.locations : [],
    transfer_locations: Array.isArray(data?.transfer_locations)
      ? data.transfer_locations
      : [],
    transfer_durations: Array.isArray(data?.transfer_durations)
      ? data.transfer_durations
      : [],
    categories: Array.isArray(data?.categories) ? data.categories : [],
  };
}
