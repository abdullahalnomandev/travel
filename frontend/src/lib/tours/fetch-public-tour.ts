import { getApiBaseUrl } from "@/lib/api/base-url";
import { PUBLIC_TOURS_CACHE_TAG } from "@/lib/tours/public-tours";

const REVALIDATE_SECONDS = 300;

/** Numeric id or DB slug — matches Laravel `Tour::resolveRouteBinding`. */
export function tourApiPathSegment(idOrSlug: string): string {
  const key = idOrSlug.trim();
  if (!key) return "";
  return encodeURIComponent(key);
}

export async function fetchPublicTour(
  idOrSlug: string,
): Promise<Record<string, unknown> | null> {
  const segment = tourApiPathSegment(idOrSlug);
  if (!segment) return null;

  const url = `${getApiBaseUrl()}/tours/${segment}`;
  const res = await fetch(url, {
    headers: { Accept: "application/json" },
    next: {
      tags: [PUBLIC_TOURS_CACHE_TAG, `tour-${decodeURIComponent(segment)}`],
      revalidate: REVALIDATE_SECONDS,
    },
  });

  if (res.status === 404) return null;
  if (!res.ok) return null;

  const json = await res.json();
  const data = json?.data ?? json;
  if (!data || typeof data !== "object") return null;
  return data as Record<string, unknown>;
}

/** @deprecated Use {@link fetchPublicTour} — accepts slug or numeric id. */
export const fetchPublicTourById = fetchPublicTour;