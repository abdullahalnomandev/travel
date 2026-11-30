import { getApiBaseUrl } from "@/lib/api/base-url";
import type { TourListing } from "@/components/tour/tour-listings";
import {
  mapApiTourToListing,
  PUBLIC_TOURS_CACHE_TAG,
} from "@/lib/tours/public-tours";

const REVALIDATE_SECONDS = 300;

export type HomeReviewCarouselItem = {
  id: number;
  tourId: string;
  rating: number;
  text: string;
  author: string;
  meta: string;
  date: string;
};

export type HomeReviewsSummary = {
  avgRating: number;
  reviewsCount: number;
};

export type HomeReviewsPayload = {
  items: HomeReviewCarouselItem[];
  summary: HomeReviewsSummary | null;
};

type TourReviewRow = {
  id?: number;
  rating?: number;
  comment?: string;
  text?: string;
  name?: string;
  customer_name?: string;
  date?: string;
  created_at?: string;
};

function tourMeta(tour: TourListing): string {
  const parts = [tour.category, tour.location].filter(Boolean);
  return parts.length ? parts.join(" · ") : tour.title || "Verified guest";
}

function mapRow(row: TourReviewRow, tour: TourListing): HomeReviewCarouselItem | null {
  const text = String(row.text ?? row.comment ?? "").trim();
  if (!text) return null;

  let date = String(row.date ?? "");
  if (!date && row.created_at) {
    const d = new Date(row.created_at);
    if (!Number.isNaN(d.getTime())) {
      date = d.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    }
  }

  return {
    id: Number(row.id) || 0,
    tourId: String(tour.id),
    rating: Math.min(5, Math.max(1, Number(row.rating) || 5)),
    text,
    author: String(row.customer_name ?? row.name ?? "Guest"),
    meta: tourMeta(tour),
    date,
  };
}

async function fetchJson<T>(path: string): Promise<T | null> {
  const url = `${getApiBaseUrl()}${path}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: { tags: [PUBLIC_TOURS_CACHE_TAG], revalidate: REVALIDATE_SECONDS },
  });
  if (!res.ok) {
    console.error(`[home-reviews] ${res.status} ${url}`);
    return null;
  }
  return (await res.json()) as T;
}

/** GET /tours/top-rated + GET /tours/{id}/reviews (existing APIs). */
export async function fetchHomePageReviews(): Promise<HomeReviewsPayload> {
  const topJson = await fetchJson<{ data?: Record<string, unknown>[] }>(
    "/tours/top-rated?limit=12",
  );
  const rows = topJson?.data ?? [];
  const tours = rows.map((r) => mapApiTourToListing(r));

  let totalReviews = 0;
  let weighted = 0;
  for (const row of rows) {
    const count = Number(row.reviews_count ?? row.reviews ?? 0);
    const avg = Number(row.avg_rating ?? row.rating ?? 0);
    if (count <= 0) continue;
    totalReviews += count;
    weighted += avg * count;
  }

  const summary: HomeReviewsSummary | null =
    totalReviews > 0
      ? {
          reviewsCount: totalReviews,
          avgRating: Math.round((weighted / totalReviews) * 10) / 10,
        }
      : null;

  const sourceTours = tours.filter((t) => t.reviewCount > 0).slice(0, 8);
  if (!sourceTours.length) {
    return { items: [], summary };
  }

  const pages = await Promise.all(
    sourceTours.map((tour) =>
      fetchJson<{ data?: TourReviewRow[] }>(
        `/tours/${tour.id}/reviews?per_page=3`,
      ),
    ),
  );

  const seen = new Set<string>();
  const items: HomeReviewCarouselItem[] = [];

  pages.forEach((page, tourIndex) => {
    const tour = sourceTours[tourIndex];
    const data = page?.data ?? [];
    data.forEach((row, rowIndex) => {
      const mapped = mapRow(row, tour);
      if (!mapped) return;
      if (!mapped.id) mapped.id = -(tourIndex * 100 + rowIndex + 1);
      const key =
        mapped.id > 0 ? String(mapped.id) : `${mapped.author}-${mapped.text.slice(0, 32)}`;
      if (seen.has(key)) return;
      seen.add(key);
      items.push(mapped);
    });
  });

  items.sort((a, b) => b.rating - a.rating);

  return { items: items.slice(0, 12), summary };
}

export function formatHomeReviewCount(count: number): string {
  if (count >= 10_000) return `${Math.floor(count / 1000)}k+ verified reviews`;
  if (count >= 1000) {
    return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k+ verified reviews`;
  }
  return `${count.toLocaleString()} verified review${count === 1 ? "" : "s"}`;
}

export function homeRatingLabel(avg: number): string {
  if (avg >= 4.8) return "Excellent";
  if (avg >= 4.5) return "Great";
  if (avg >= 4.0) return "Very good";
  if (avg >= 3.5) return "Good";
  return "Rated";
}
